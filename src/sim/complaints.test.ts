import { test, expect } from "vitest";
import { create, key, valid, type City, type Cell } from "./city";
import {
  civicState,
  complaintStats,
  duration,
  reconcile,
  repair,
  report,
  scoreOf,
  speedWeight,
  validCivic,
  state,
} from "./services";
import { services as b, cityRules as r } from "../config/balance";
import { categories, locked, levelOf, all } from "../ui/menu";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) },
});
const street = () =>
  put({ ...create(0, 1, false), water: true }, cell(cx, cz - 1, "soi"), cell(cx - 1, cz - 1, "home", 1));
const day = 24;

test("speed weight: full credit when fast, floor when slow, never zero", () => {
  expect(speedWeight(0)).toBe(1);
  expect(speedWeight(b.repairGood)).toBe(1);
  expect(speedWeight(b.repairGood * b.satisfySlow)).toBeCloseTo(b.satisfyFloor, 6);
  expect(speedWeight(1e6)).toBeCloseTo(b.satisfyFloor, 6);
  expect(speedWeight(b.repairGood * 2)).toBeLessThan(1);
  expect(speedWeight(b.repairGood * 2)).toBeGreaterThan(b.satisfyFloor);
});

test("satisfaction with 7 of 11 resolved is not 0 even when all were slow", () => {
  const slow = { ...civicState(), closed: 7, good: 0, hours: 7 * 100, score: 7 * b.satisfyFloor };
  const st = complaintStats(slow, 4);
  expect(st.total).toBe(11);
  expect(st.share).toBe(64);
  expect(st.satisfaction).toBeGreaterThan(0);
  const fast = { ...slow, good: 7, score: 7 };
  expect(complaintStats(fast, 4).satisfaction).toBe(64);
  expect(complaintStats(fast, 4).satisfaction).toBeGreaterThan(st.satisfaction);
  expect(complaintStats(civicState(), 0).satisfaction).toBe(100);
  expect(complaintStats({ ...civicState(), closed: 0 }, 3).satisfaction).toBe(0);
});

test("old saves without a score still produce a sensible satisfaction", () => {
  const old = { ...civicState(), closed: 7, good: 0, hours: 700 };
  expect(scoreOf(old)).toBeCloseTo(7 * b.satisfyFloor, 6);
  expect(complaintStats(old, 4).satisfaction).toBeGreaterThan(0);
  expect(validCivic(old)).toBe(true);
  expect(valid({ ...create(0), civic: old })).toBe(true);
  expect(validCivic({ ...old, score: 99 })).toBe(false);
});

test("average resolve time counts in-game hours, not real time", () => {
  // Opened at hour 0 and fixed 48 game hours (2 days) later.
  const s0 = reconcile(street());
  expect(Object.keys(state(s0).opened).length).toBeGreaterThan(0);
  const fixed = put(
    { ...s0, hour: s0.hour + 2 * day },
    cell(cx, cz - 1, "soi"),
    cell(cx - 1, cz - 1, "home", 0),
  );
  const s1 = reconcile(fixed);
  const u = state(s1);
  expect(u.closed).toBeGreaterThan(0);
  expect(u.hours / u.closed).toBeCloseTo(2 * day, 6);
  expect(complaintStats(u, 0).average).toBeCloseTo(48, 6);
  expect(duration(48)).toBe("2 วัน 0 ชม.");
  expect(duration(5)).toBe("5 ชม.");
  expect(duration(30)).toBe("1 วัน 6 ชม.");
});

test("a repair team is temporary: the complaint stays open until the cause is built", () => {
  let s = reconcile(street());
  const before = state(s);
  expect(report(s).issues.has("walk")).toBe(true);
  s = { ...s, cash: 1e9 };
  const fixed = repair(s, "walk");
  expect(report(fixed).issues.has("walk")).toBe(false);
  const after = state(reconcile({ ...fixed, hour: fixed.hour + 1 }));
  expect(after.opened.walk).toBe(before.opened.walk);
  expect(after.closed).toBe(before.closed);
  // Building a sidewalk removes the cause and closes it for real.
  const built = put(fixed, { ...fixed.cells[key(cx, cz - 1)], mods: ["walk", "lamp", "buried"] });
  const done = state(reconcile({ ...built, hour: built.hour + 5 }));
  expect(done.opened.walk).toBeUndefined();
  expect(done.closed).toBeGreaterThan(before.closed);
  expect(done.score!).toBeGreaterThan(0);
});

test("build menu: everything is listed once and locks come only from city level", () => {
  expect(new Set(all).size).toBe(all.length);
  const names = categories.map((c) => c.id);
  for (const id of ["roads", "utilities", "waste", "services"]) expect(names).toContain(id);
  for (const k of ["soi", "road", "walk", "signal"]) expect(categories[0].tools).toContain(k);
  for (const k of ["water", "solar", "buried", "sewage", "pump"]) expect(categories[1].tools).toContain(k);
  for (const k of ["bin", "recycle", "dump", "burn"]) expect(categories[2].tools).toContain(k);
  for (const k of ["police", "fire", "clinic", "school", "park"]) expect(categories[3].tools).toContain(k);
  expect(locked("hospital", 1)).toBe(true);
  expect(locked("hospital", levelOf("hospital"))).toBe(false);
  expect(locked("bin", 1)).toBe(false);
  expect(levelOf("tunnel")).toBe(6);
});
