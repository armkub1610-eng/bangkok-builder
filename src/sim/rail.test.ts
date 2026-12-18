import { test, expect } from "vitest";
import { create, key, valid, stats, type City, type Cell } from "./city";
import { report, landFn } from "./services";
import { visitors, festivals } from "./tourism";
import { tourism as k, cityRules as r } from "../config/balance";
import { categories } from "../ui/menu";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) },
});
const base = (level = 5, ...extra: Cell[]) => {
  const cs: Cell[] = [];
  for (let j = 1; j <= 5; j++) cs.push(cell(cx, cz - j, "soi"), cell(cx - 1, cz - j, "home", 2));
  return put({ ...create(0, 1, false), water: true, level }, ...cs, ...extra);
};

test("a rail station lifts land value around it and earns fares", () => {
  const plain = base(), rail = base(5, cell(cx + 3, cz - 2, "skystation"), cell(cx + 4, cz - 2, "track"), cell(cx + 5, cz - 2, "subway"));
  const land = (s: City) => landFn(s)(cx - 1, cz - 2);
  expect(land(rail)).toBeCloseTo(land(plain) + k.rail.landBoost, 6);
  expect(land(put(plain, cell(cx + 80, cz, "subway")))).toBe(land(plain));
  expect(stats(rail).railFare).toBeGreaterThan(0);
  expect(stats(plain).railFare).toBe(0);
  expect(stats(rail).land).toBeGreaterThan(stats(plain).land);
  for (const kind of ["monorail", "subway"]) expect(stats(base(5, cell(cx + 3, cz - 2, kind as Cell["kind"]), cell(cx + 4, cz - 2, "track"), cell(cx + 5, cz - 2, "skystation"))).railFare).toBeGreaterThan(0);
  // A lone station with no track works for nothing.
  expect(stats(base(5, cell(cx + 3, cz - 2, "skystation"))).railFare).toBe(0);
  expect(land(base(5, cell(cx + 3, cz - 2, "skystation")))).toBeCloseTo(land(plain), 6);
  expect(stats(rail).trains).toBe(1);
});

test("an airport raises tourist arrivals; a marina is an attraction", () => {
  const withAttr = base(5, cell(cx + 3, cz - 1, "temple"), cell(cx + 3, cz - 3, "hotel"));
  const flying = put(withAttr, cell(cx + 4, cz - 1, "airport"));
  expect(visitors(flying, report(flying)).arrivals).toBeGreaterThan(visitors(withAttr, report(withAttr)).arrivals);
  const marina = base(5, cell(cx + 3, cz - 1, "marina"));
  expect(visitors(marina, report(marina)).arrivals).toBeGreaterThan(0);
});

test("world-class events appear only at their city level", () => {
  const keys = (s: City) => festivals(s, report(s)).map((f) => f.key);
  expect(keys(base(4))).not.toContain("concert");
  expect(keys(base(5))).toContain("concert");
  expect(keys(base(5))).not.toContain("grandprix");
  expect(keys(base(7))).toEqual(expect.arrayContaining(["concert", "grandprix", "expo"]));
});

test("new buildings are in the menu and saves load", () => {
  const tools = categories.flatMap((c) => c.tools);
  for (const t of ["skystation", "monorail", "subway", "airport", "marina"]) expect(tools).toContain(t);
  expect(valid(JSON.parse(JSON.stringify(create(0))))).toBe(true);
});

test("track joins stations in a line; a gap breaks it; venue festivals need their venue", async () => {
  const { linked } = await import("./rail");
  const line = base(5, cell(cx, cz - 7, "skystation"), cell(cx + 1, cz - 7, "track"), cell(cx + 2, cz - 7, "track"), cell(cx + 3, cz - 7, "monorail"));
  expect(linked(line).size).toBe(2);
  const gap = base(5, cell(cx, cz - 7, "skystation"), cell(cx + 1, cz - 7, "track"), cell(cx + 3, cz - 7, "track"), cell(cx + 4, cz - 7, "monorail"));
  expect(linked(gap).size).toBe(0);
  const keys = (s: City) => festivals(s, report(s)).map((f) => f.key);
  expect(keys(base(5))).not.toContain("boxfight");
  expect(keys(base(5, cell(cx + 8, cz - 7, "boxing")))).toContain("boxfight");
  expect(keys(base(5, cell(cx + 8, cz - 7, "ferry")))).toContain("islandfest");
});
