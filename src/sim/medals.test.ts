import { test, expect } from "vitest";
import { create, key, valid, step, stats, type City, type Cell } from "./city";
import { report } from "./services";
import { earned, award, validMedals } from "./medals";
import { medals as k, time, cityRules as r } from "../config/balance";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"]): Cell => ({ x, z, kind, tier: 0, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({ ...s, cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) } });
const got = (s: City) => earned(s, report(s), stats(s));
const base = () => ({ ...create(0, 1, false), water: true, level: 4, hour: 400 * time.day });

test("medals follow their rules", () => {
  const s = base();
  expect(got(s)).not.toContain("rail10");
  const rail = put(s, ...Array.from({ length: 10 }, (_, i) => cell(cx + 10 + i, cz + 10, "skystation")));
  expect(got(rail)).toContain("rail10");
  expect(got(rail)).not.toContain("rail100");
  expect(got({ ...s, tourists: 2e6 })).toContain("tourists");
  expect(got({ ...s, level: 7 })).toContain("world");
  const wet = { ...s, eventLog: [{ day: 395, kind: "flood", prepared: false, cost: 0 }] } as unknown as City;
  expect(got(wet)).not.toContain("dryYear");
  expect(got(s)).toContain("dryYear");
});

test("a medal is awarded once and pays the reward", () => {
  const s = base();
  const a = award(s, ["first"], 5);
  expect(a.fresh).toEqual(["first"]);
  expect(award({ ...s, medals: a.medals }, ["first", "town"], 6).fresh).toEqual(["town"]);
  const run = step({ ...s, hour: 400 * time.day - 1, level: 7 }, 2);
  expect(run.medals?.some((m) => m.key === "world")).toBe(true);
  expect(run.ended).toBeGreaterThan(0);
  expect(run.cash).toBeGreaterThan(s.cash);
  expect(k.reward).toBeGreaterThan(0);
});

test("medal fields validate and old saves load", () => {
  expect(validMedals({ medals: [{ key: "first", day: 3 }] })).toBe(true);
  expect(validMedals({ medals: [{ key: "bogus", day: 3 }] })).toBe(false);
  expect(validMedals({ ended: -1 })).toBe(false);
  expect(valid(JSON.parse(JSON.stringify(create(0))))).toBe(true);
  expect(valid({ ...create(0), ended: 5, medals: [{ key: "world", day: 5 }] })).toBe(true);
});
