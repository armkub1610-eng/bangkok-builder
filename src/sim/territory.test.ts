import { test, expect } from "vitest";
import { create, quote, build, valid, type City, type Point } from "./city";
import { owns, owned, isOpen, openMap, buyable, buyLand } from "./territory";
import { district, terrain } from "./land";
import { world as w, cityRules as r } from "../config/balance";

const half = w.size / 2,
  count = (w.size / w.district) ** 2,
  top = (s: City) => ({ ...s, level: 7 });
const tiles = function* () {
  for (let x = -half; x < half; x++) for (let z = -half; z < half; z++) yield [x, z] as Point;
};
const kind = (p: Point) => terrain(p[0] + 0.5, p[1] + 0.5);
const wet = (p: Point) => ["river", "canal", "sea"].includes(kind(p));
const beside = (p: Point, kinds: string[]) =>
  [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => kinds.includes(kind([p[0] + a, p[1] + b])));

test("the open map lets a road go on land in every district; the challenge map only in bought ones", () => {
  const open = top(create(0, 1, true, true)),
    closed = top(create()),
    home = r.starts[0][2],
    done = new Set<number>();
  for (const p of tiles()) {
    const d = district(p[0] + 0.5, p[1] + 0.5);
    if (done.has(d) || kind(p) !== "land" || open.cells[p[0] + "," + p[1]]) continue;
    const plan = { tool: "soi" as const, a: p, b: p };
    if (quote(open, plan).error) continue; // heritage blocks in the old town
    done.add(d);
    expect(quote(closed, plan).error).toBe(d === home ? "" : "locked");
    expect(valid(build(open, plan)!)).toBe(true);
  }
  expect(done.size).toBe(count);
});
test("water takes only bridges, piers and ferries, and only beside land", () => {
  const s = top(create(0, 1, true, true));
  let shore: Point | undefined, deep: Point | undefined;
  for (const p of tiles()) {
    if (!wet(p)) continue;
    if (!shore && beside(p, ["land"])) shore = p;
    if (!deep && !beside(p, ["land", "island"])) deep = p;
    if (shore && deep) break;
  }
  const q = (tool: string, p: Point) => quote(s, { tool: tool as "soi", a: p, b: p }).error;
  for (const tool of ["pier", "bridge", "ferry"]) {
    expect(q(tool, shore!)).toBe("");
    expect(q(tool, deep!)).toBe("wet");
  }
  for (const tool of ["soi", "home", "police", "park", "factory"]) expect(q(tool, shore!)).toBe("wet");
});
test("the island opens with the map and needs a ferry or a bridge first", () => {
  const s = top(create(0, 1, true, true));
  let isle: Point | undefined;
  for (const p of tiles()) if (kind(p) === "island") { isle = p; break; }
  const plan = { tool: "soi" as const, a: isle!, b: isle! };
  expect(quote(s, plan).error).toBe("needFerry");
  expect(quote(top(create()), plan).error).toBe("locked");
  let dock: Point | undefined;
  for (const p of tiles()) if (kind(p) === "land" && beside(p, ["sea", "river"]) && !s.cells[p[0] + "," + p[1]] && !quote(s, { tool: "ferry", a: p, b: p }).error) { dock = p; break; }
  const withFerry = build(s, { tool: "ferry", a: dock!, b: dock! })!;
  expect(quote(withFerry, plan).error).toBe("");
});
test("switching a save to the open map keeps its districts and cannot be undone", () => {
  const s = create(),
    cx = r.starts[0][0],
    cz = r.starts[0][1],
    bought = buyLand({ ...s, cash: 1e9 }, buyable(s)[0]) as City,
    far: Point = [cx + 100 < half ? cx + 100 : cx - 100, cz];
  expect(isOpen(bought)).toBe(false);
  expect(owns(bought, far[0], far[1])).toBe(false);
  const open = openMap(bought);
  expect(open.open).toBe(true);
  expect(owned(open)).toEqual(owned(bought));
  expect(open.cash).toBe(bought.cash);
  expect(owns(open, far[0], far[1])).toBe(true);
  expect(buyable(open)).toEqual([]);
  expect(buyLand(open, 0)).toBe("invalid");
  expect(openMap(open)).toBe(open);
  expect(valid(JSON.parse(JSON.stringify(open)))).toBe(true);
  // Something built outside the bought districts is only valid while the map stays open.
  const cells = { ...open.cells, [far[0] + "," + far[1]]: { x: far[0], z: far[1], kind: "park" as const, tier: 0, age: 0 } };
  expect(valid({ ...open, cells })).toBe(true);
  expect(valid({ ...open, cells, open: undefined })).toBe(false);
});
test("new games: open by choice, sandbox always open, old saves stay as they were", () => {
  expect(create().open).toBeUndefined();
  expect(isOpen(create())).toBe(false);
  expect(create(0, 1, true, true).open).toBe(true);
  expect(isOpen(create(0, r.free))).toBe(true);
  expect(buyable(create(0, r.free))).toEqual([]);
  const old = JSON.parse(JSON.stringify(create()));
  delete old.open;
  expect(valid(old)).toBe(true);
  expect(valid({ ...old, open: "yes" })).toBe(false);
});
