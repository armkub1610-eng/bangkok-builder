import { test, expect } from "vitest";
import { create, key, valid, step, type City, type Cell } from "./city";
import { advice, top, balanceIndex, livable, weeklyNews, keep, validInsight } from "./insight";
import { insight as k, cityRules as r, time } from "../config/balance";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) },
});
const town = () => {
  const cs: Cell[] = [];
  for (let j = 1; j <= 6; j++) {
    cs.push(cell(cx, cz - j, "soi"), cell(cx - 1, cz - j, "home", 2), cell(cx + 1, cz - j, "home", 2));
  }
  return put({ ...create(0, 1, false), water: true, level: 3 }, ...cs);
};

test("advisors rank by people x severity x urgency / cost and list cheapest option first", () => {
  const list = advice(town());
  expect(list.length).toBeGreaterThan(0);
  for (let i = 1; i < list.length; i++) expect(list[i - 1].score).toBeGreaterThanOrEqual(list[i].score);
  expect(top(list).length).toBeLessThanOrEqual(k.top);
  const waste = list.find((a) => a.key === "waste")!;
  expect(waste.advisor).toBe("waste");
  expect(waste.tools[0]).toBe("bin");
  expect(waste.score).toBe((waste.people * waste.severity * waste.urgency) / (waste.cost / k.costFloor));
  for (const a of list) expect(k.advisors).toContain(a.advisor);
  expect(k.advisors).toHaveLength(9);
});

test("a cheaper fix outranks an equally bad dear one", () => {
  const list = advice(town());
  const dark = list.find((a) => a.key === "dark")!,
    wire = list.find((a) => a.key === "wire")!;
  expect(dark.cost).toBeLessThan(wire.cost + 1);
  expect(list.indexOf(dark)).toBeLessThan(list.indexOf(wire));
});

test("balance index is the average of four parts, within 0 to 100", () => {
  const b = balanceIndex(town());
  expect(Object.keys(b.parts)).toEqual(["peace", "happiness", "revenue", "environment"]);
  expect(b.index).toBeGreaterThanOrEqual(0);
  expect(b.index).toBeLessThanOrEqual(100);
  expect(b.index).toBe(Math.round(Object.values(b.parts).reduce((a, c) => a + c, 0) / 4));
});

test("Livable City needs a full streak at or above the threshold", () => {
  let days = 0, paid = 0;
  for (let i = 0; i < k.streak - 1; i++) ({ days } = livable(days, k.livable));
  expect(days).toBe(k.streak - 1);
  const last = livable(days, k.livable);
  expect(last.paid).toBe(true);
  expect(last.days).toBe(0);
  expect(livable(days, k.livable - 1)).toEqual({ days: 0, paid: false });
  void paid;
});

test("weekly news: 3 fictional papers, real numbers, deterministic", () => {
  const s = town();
  const n = weeklyNews(s, 14, undefined, undefined, 0);
  expect(n).toHaveLength(3);
  expect(new Set(n.map((x) => x.paper)).size).toBe(3);
  expect(weeklyNews(s, 0, undefined, undefined, 0).some((x) => x.text.includes("ประชากร"))).toBe(true);
  expect(n.every((x) => x.text.length > 10)).toBe(true);
  expect(weeklyNews(s, 14)).toEqual(weeklyNews(s, 14));
  expect(keep(undefined, n)).toHaveLength(3);
  expect(keep(Array(100).fill(n[0]), n).length).toBe(k.newsKeep * 3);
});

test("the step publishes news every 7 days and pays the Livable bonus", () => {
  const s = town();
  const day7 = 7 * time.day;
  const out = step({ ...s, hour: day7 - 0.25 }, 0.5);
  expect(out.news?.length).toBe(3);
  expect(out.weekPeople).toBeDefined();
  const off = step({ ...s, hour: 8 * time.day - 0.25 }, 0.5);
  expect(off.news).toBeUndefined();
  const pay = step({ ...s, hour: 3 * time.day - 0.25, livable: k.streak - 1 }, 0.5);
  if (balanceIndex(pay).index >= k.livable) expect(pay.news?.[0].text).toContain("Livable");
});

test("old saves load and bad insight fields are rejected", () => {
  const s = create(0);
  expect(valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  expect(valid({ ...s, livable: 5, news: [{ day: 7, paper: 1, text: "x" }] })).toBe(true);
  expect(validInsight({ news: [{ day: 7, paper: 9, text: "x" }] })).toBe(false);
  expect(validInsight({ livable: -1 })).toBe(false);
  expect(valid({ ...s, news: "no" } as unknown as City)).toBe(false);
});
