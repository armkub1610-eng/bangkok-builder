import { test, expect } from "vitest";
import { clock, traffic as k, cityRules as r, time } from "../config/balance";
import {
  visualAdvance,
  visualDaySeconds,
  calendarDaySeconds,
  visualRatio,
  timeOfDay,
  advance,
} from "./model";
import { profile, isRush } from "./traffic";
import { create, valid, step } from "./city";
import {
  target,
  mix,
  pick,
  limit,
  homebound,
  advance as move,
  fade,
  kinds,
} from "./vehicles";

test("visual day lasts 12 minutes at 1x, 4 at 3x and 72 seconds at 10x", () => {
  expect(visualDaySeconds(1)).toBe(720);
  expect(visualDaySeconds(3)).toBe(240);
  expect(visualDaySeconds(10)).toBe(72);
  expect(visualDaySeconds(0)).toBe(Infinity);
});

test("the economy calendar keeps its speed: 8 seconds a day and 48 minutes a year at 3x", () => {
  expect(calendarDaySeconds(1)).toBe(24);
  expect(calendarDaySeconds(3)).toBe(8);
  expect(calendarDaySeconds(10)).toBe(2.4);
  expect((calendarDaySeconds(3) * r.days) / 60).toBeCloseTo(48.67, 1);
  expect(clock.economyDaySeconds).toBe(time.day * (time.second / time.second));
});

test("one real second advances the calendar by speed hours and the visual clock 30 times less", () => {
  const ticks = time.second / time.tickMs;
  let cal = 0,
    vis = 0;
  for (let i = 0; i < ticks; i++) {
    cal = advance(cal, 3);
    vis = visualAdvance(vis, 3);
  }
  expect(cal).toBeCloseTo(3, 6);
  expect(visualRatio).toBe(30);
  expect(vis).toBeCloseTo(3 / 30, 6);
  // A full visual day at 3x takes 240 real seconds.
  let h = 0;
  for (let i = 0; i < 240 * ticks; i++) h = visualAdvance(h, 3);
  expect(h).toBeCloseTo(24, 4);
  // Paused: neither clock moves.
  expect(advance(5, 0)).toBe(5);
  expect(visualAdvance(5, 0)).toBe(5);
});

test("old saves follow the calendar for time of day until they get a visual clock", () => {
  expect(timeOfDay({ hour: 33 })).toBe(9);
  expect(timeOfDay({ hour: 33, vhour: 14.5 })).toBe(14.5);
  const s = create(0);
  expect(valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  expect(valid({ ...s, vhour: 12.5 })).toBe(true);
  expect(valid({ ...s, vhour: -1 })).toBe(false);
  expect(valid({ ...s, vhour: NaN })).toBe(false);
  // The calendar steps without touching the visual clock.
  expect(step({ ...s, vhour: 6 }, 0.5).vhour).toBe(6);
});

test("demand curve: 15% at night, 100% in both rushes, 50-70% otherwise", () => {
  for (const h of [1, 2, 3, 4, 5]) expect(profile(h)).toBeCloseTo(0.15, 6);
  for (const h of [7, 7.5, 8, 8.9, 9, 17, 18, 18.9, 19]) expect(profile(h)).toBe(1);
  for (const h of [10.5, 11, 12, 13, 14, 15, 16, 20, 20.5, 21])
    expect(profile(h)).toBeGreaterThanOrEqual(0.5);
  for (const h of [12, 13, 14, 15, 16]) expect(profile(h)).toBeLessThanOrEqual(0.7);
  for (let h = 0; h < 24; h += 0.25) {
    expect(profile(h)).toBeGreaterThan(0);
    expect(profile(h)).toBeLessThanOrEqual(1);
  }
  expect(profile(24 + 8)).toBe(1);
  expect(isRush(7.5)).toBe(true);
  expect(isRush(17.5)).toBe(true);
  expect(isRush(19.5)).toBe(false);
  expect(isRush(16.8)).toBe(false);
  expect(k.profile[0][1]).toBe(k.profile[k.profile.length - 1][1]);
});

test("vehicle count scales with population, follows demand and is never empty", () => {
  const cap = limit(2, false);
  expect(target(0, 1, cap)).toBe(0);
  expect(target(5, 0.15, cap)).toBe(k.vehicles.minimum);
  expect(target(3000, 1, cap)).toBeGreaterThan(target(300, 1, cap));
  expect(target(3000, 0.15, cap)).toBeLessThan(target(3000, 1, cap));
  expect(target(3000, 0.15, cap)).toBeGreaterThan(0);
  expect(target(1e7, 1, cap)).toBe(cap);
});

test("caps shrink on low quality and in battery saver", () => {
  expect(limit(0, false)).toBeLessThan(limit(1, false));
  expect(limit(1, false)).toBeLessThan(limit(2, false));
  expect(limit(1, true)).toBeLessThan(limit(1, false));
  expect(limit(9, false)).toBe(limit(2, false));
});

test("taxis, trucks and motorbikes dominate at night, cars by day", () => {
  const night = mix(0.15),
    day = mix(1);
  const ext = (m: Record<string, number>) => m.taxi + m.truck + m.moto;
  expect(ext(night)).toBeGreaterThan(ext(day));
  expect(night.taxi).toBeGreaterThan(day.taxi);
  expect(night.truck).toBeGreaterThan(day.truck);
  expect(night.moto).toBeGreaterThan(day.moto);
  expect(day.car).toBeGreaterThan(night.car);
  const draws = Array.from({ length: 1000 }, (_, i) => pick(night, (i + 0.5) / 1000));
  for (const kind of kinds) expect(draws.includes(kind)).toBe(true);
  expect(pick(day, 0.999999)).toBe("truck");
  expect(pick(day, 0)).toBe("car");
});

test("trips head to work in the morning and home in the evening", () => {
  expect(homebound(8)).toBeLessThan(0.3);
  expect(homebound(18)).toBeGreaterThan(0.7);
});

test("vehicles slow in a jam and fade in and out at the ends of a trip", () => {
  const free = move(0, 0.1, "car", 0),
    jam = move(0, 0.1, "car", 2);
  expect(free).toBeGreaterThan(jam);
  expect(move(0, 0.1, "moto", 0)).toBeGreaterThan(free);
  expect(move(0, 0.1, "truck", 0)).toBeLessThan(free);
  expect(move(3, 0, "car", 0)).toBe(3);
  expect(fade(0, 12)).toBe(0);
  expect(fade(6, 12)).toBe(1);
  expect(fade(11, 12)).toBe(0);
  expect(fade(0.7, 12)).toBeGreaterThan(0);
  expect(fade(0.7, 12)).toBeLessThan(1);
});

test("the vehicle mix covers tuk-tuks and buses and sums to one", () => {
  for (const f of [0.15, 0.5, 1]) {
    const m = mix(f);
    expect(Object.values(m).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9);
    expect(m.tuk).toBeGreaterThan(0);
    expect(m.bus).toBeGreaterThan(0);
  }
  expect(mix(1).bus).toBeGreaterThan(mix(0.15).bus);
});
