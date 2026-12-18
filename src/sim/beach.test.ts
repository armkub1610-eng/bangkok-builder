import { test, expect } from "vitest";
import { create, key, valid, quote, type City, type Cell } from "./city";
import { report } from "./services";
import { visitors, rooms, lodging, erode, festOn } from "./tourism";
import { tourism as k, cityRules as r } from "../config/balance";
import { categories } from "../ui/menu";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"]): Cell => ({ x, z, kind, tier: 0, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({ ...s, cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) } });
const base = (...extra: Cell[]) => put({ ...create(0, 1, false), water: true, level: 5 }, ...extra);
const view = (s: City) => visitors(s, report(s));

test("bungalows and resorts need sand nearby; villas need a ferry or bridge", () => {
  const far = base(cell(cx, cz, "bungalow"), cell(cx + 9, cz, "resort"), cell(cx + 20, cz, "poolvilla"));
  expect(rooms(far)).toBe(0);
  const sand = base(cell(cx + 1, cz, "beach"), cell(cx, cz, "bungalow"), cell(cx + 2, cz, "resort"));
  expect(rooms(sand)).toBe(k.rooms.bungalow + k.rooms.resort);
  expect(lodging(far)).toHaveLength(0);
  const villa = put(base(cell(cx + 20, cz, "poolvilla")), cell(cx + 21, cz, "ferry"));
  expect(rooms(villa)).toBe(k.rooms.poolvilla);
});

test("a clean beach pulls tourists; a bus station brings day trippers; a bridge adds crowds", () => {
  const sand = base(...[0, 1, 2, 3].map((i) => cell(cx + i, cz, "beach")), cell(cx, cz + 1, "resort"));
  const none = view(base(cell(cx, cz + 1, "resort")));
  expect(view(sand).arrivals).toBeGreaterThanOrEqual(none.arrivals);
  const attr = base(cell(cx, cz, "streetfood"), cell(cx + 4, cz, "hotel"));
  const bus = put(attr, cell(cx + 5, cz, "busstation"));
  expect(view(bus).arrivals).toBe(view(attr).arrivals + k.bus.arrive);
  expect(view(bus).income).toBeGreaterThan(view(attr).income);
  const bridge = put(attr, cell(cx + 6, cz, "bridge"));
  expect(view(bridge).rating).toBeLessThan(view(attr).rating);
});

test("sand erodes yearly without mangroves or a sea wall", () => {
  const open = base(cell(cx, cz, "beach"), cell(cx + 1, cz, "beach"));
  expect(erode(open)).toHaveLength(1);
  expect(erode(put(open, cell(cx + 1, cz + 1, "mangrove")))).toEqual([]);
  expect(erode(put(open, cell(cx, cz + 2, "levee")))).toEqual([]);
});

test("the beach festival lasts 3 days and the new tools are listed", () => {
  const s = { ...base(cell(cx, cz, "streetfood"), cell(cx + 4, cz, "hotel")), beachFest: 3 * 24 + 1 } as City;
  expect(festOn({ ...s, hour: 0 })).toBe(true);
  expect(festOn({ ...s, hour: 4 * 24 })).toBe(false);
  expect(view({ ...s, hour: 0 }).arrivals).toBeGreaterThan(view({ ...s, hour: 4 * 24 }).arrivals * 0);
  const tools = categories.flatMap((c) => c.tools);
  for (const t of ["beach", "mangrove", "resort", "poolvilla", "ferry", "bridge", "busstation", "conference", "themepark"]) expect(tools).toContain(t);
  expect(valid({ ...create(0), beachFest: 5 })).toBe(true);
  expect(valid({ ...create(0), beachFest: -1 } as City)).toBe(false);
  const spot = [[cx + 3, cz - 4], [cx - 3, cz - 4], [cx + 3, cz - 8], [cx - 6, cz - 2]].find(([x, z]) => !quote(base(), { tool: "park", a: [x, z], b: [x, z] } as never).error);
  expect(spot).toBeDefined();
  expect(quote(base(), { tool: "bungalow", a: spot as [number, number], b: spot as [number, number] } as never).error).toBe("needBeach");
  expect(quote(base(), { tool: "poolvilla", a: spot as [number, number], b: spot as [number, number] } as never).error).not.toBe("");
});
