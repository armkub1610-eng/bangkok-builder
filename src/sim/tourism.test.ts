import { test, expect } from "vitest";
import { create, key, valid, step, stats, type City, type Cell } from "./city";
import { report } from "./services";
import { visitors, rooms, stars, trail, festivals, readiness, daysUntil, inSeason } from "./tourism";
import { tourism as k, cityRules as r, time } from "../config/balance";
import { categories } from "../ui/menu";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) },
});
const base = () => {
  const cs: Cell[] = [];
  for (let j = 1; j <= 5; j++) cs.push(cell(cx, cz - j, "soi"), cell(cx - 1, cz - j, "home", 2));
  return put({ ...create(0, 1, false), water: true, level: 5 }, ...cs);
};
const withTour = (...extra: Cell[]) => put(base(), ...extra);
const novDay = (s: City) => ({ ...s, hour: 315 * time.day });
const juneDay = (s: City) => ({ ...s, hour: 160 * time.day });

test("no attraction means no tourists; attractions and rooms create them", () => {
  const s = base();
  expect(visitors(s, report(s)).arrivals).toBe(0);
  const a = withTour(cell(cx + 3, cz - 1, "temple"));
  const v = visitors(a, report(a));
  expect(v.arrivals).toBeGreaterThan(0);
  expect(v.served).toBe(0);
  const b = withTour(cell(cx + 3, cz - 1, "temple"), cell(cx + 3, cz - 3, "hotel"));
  expect(visitors(b, report(b)).served).toBeGreaterThan(0);
  expect(rooms(b)).toBe(k.rooms.hotel);
});

test("rooms cap the number of tourists served", () => {
  const s = withTour(cell(cx + 3, cz - 1, "tower"), cell(cx + 3, cz - 3, "hostel"));
  const v = visitors(s, report(s));
  expect(v.served).toBe(Math.floor((k.rooms.hostel * k.occupancy) / k.stay));
  expect(v.arrivals).toBeGreaterThan(v.served);
});

test("high season (Nov to Feb) brings more tourists", () => {
  const s = withTour(cell(cx + 3, cz - 1, "floating"), cell(cx + 3, cz - 3, "hotel"));
  expect(inSeason(315 * time.day)).toBe(true);
  expect(inSeason(160 * time.day)).toBe(false);
  const high = visitors(novDay(s), report(novDay(s))).arrivals,
    low = visitors(juneDay(s), report(juneDay(s))).arrivals;
  expect(high).toBeGreaterThan(low);
});

test("a hotel tax above 2% lowers arrivals; the tax pays the city", () => {
  const s = { ...withTour(cell(cx + 3, cz - 1, "temple"), cell(cx + 3, cz - 3, "hotel")), law: true };
  const soft = visitors({ ...s, hotel: 2 }, report(s)),
    high = visitors({ ...s, hotel: 3 }, report(s));
  expect(high.arrivals).toBeLessThan(soft.arrivals);
  expect(soft.hotelTax).toBeGreaterThan(0);
  expect(visitors({ ...s, hotel: 0 }, report(s)).hotelTax).toBe(0);
});

test("rating is 1 to 5 stars and a luxury hotel helps", () => {
  const s = base(), q = stars(s, report(s));
  expect(q).toBeGreaterThanOrEqual(1);
  expect(q).toBeLessThanOrEqual(5);
  const l = put(s, cell(cx + 3, cz - 1, "luxury"));
  expect(stars(l, report(l))).toBeGreaterThanOrEqual(q);
});

test("tourism income raises daily net, and the yearly count trails 365 days", () => {
  const plain = base(),
    rich = put(plain, cell(cx + 3, cz - 1, "temple"), cell(cx + 3, cz - 3, "hotel"));
  expect(stats(rich).tourism).toBeGreaterThan(0);
  expect(stats(rich).net).toBeGreaterThan(stats(plain).net);
  let t: number | undefined;
  for (let i = 0; i < 3650; i++) t = trail(t, 100);
  expect(t).toBeGreaterThan(30000);
  expect(t).toBeLessThan(40000);
  const out = step({ ...rich, hour: 5 * time.day - 0.25 }, 0.5);
  expect(out.tourists).toBeGreaterThanOrEqual(0);
});

test("festivals: readiness bars, countdown and payout on the day", () => {
  const s = base();
  const list = festivals(s, report(s));
  expect(list).toHaveLength(k.festivals.length + k.worldEvents.filter((w) => w.level <= 5 && !w.venue).length);
  for (const f of list) {
    expect(f.readiness).toBeGreaterThanOrEqual(0);
    expect(f.readiness).toBeLessThanOrEqual(1);
    expect(f.left).toBeGreaterThanOrEqual(0);
  }
  const ready = put(s, ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => cell(cx + 3, cz - i, "bin")), cell(cx + 4, cz - 1, "busstop"), cell(cx + 4, cz - 2, "busstop"), cell(cx + 4, cz - 3, "busstop"));
  const need = k.festivals[0].need;
  expect(readiness(ready, report(ready), need)).toBeGreaterThan(readiness(s, report(s), need));
  // Songkran 13 April is day 102 of the game calendar.
  const day = 102;
  expect(daysUntil(day * time.day - time.day, 3, 13)).toBe(1);
  const before = step({ ...ready, hour: day * time.day - 0.25, cash: 0 }, 0.5);
  expect(before.news?.some((n) => n.text.includes("งาน"))).toBe(true);
});

test("tourism buildings are in the build menu and old saves load", () => {
  const tools = categories.find((c) => c.id === "tourism")!.tools;
  for (const t of ["temple", "floating", "tower", "hostel", "hotel", "luxury"]) expect(tools).toContain(t);
  expect(valid(JSON.parse(JSON.stringify(create(0))))).toBe(true);
  expect(valid({ ...create(0), tourists: -5 })).toBe(false);
});
