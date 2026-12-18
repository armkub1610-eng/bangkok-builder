import { test, expect } from "vitest";
import {
  create,
  step,
  stats,
  build,
  quote,
  valid,
  demand,
  type City,
  type Tool,
} from "./city";
import { cityRules as r } from "../config/balance";
function place(s: City, tool: Tool, i = 0, j = 0, u = i, v = j) {
  const [x, z] = r.starts[s.start];
  const p = { tool, a: [x + i, z + j], b: [x + u, z + v] } as const;
  const q = {
    tool,
    a: [...p.a] as [number, number],
    b: [...p.b] as [number, number],
  };
  expect(quote(s, q).error).toBe("");
  return build(s, q)!;
}
for (let n = 0; n < 3; n++)
  test("starter construction " + n, () => {
    let s = create(n);
    s = place(s, "soi", 0, 0, 0, -4);
    expect(s.cash).toBe(r.funds[1] - 480000);
    s = place(s, "home", -6, -1, -1, -1);
    s = place(s, "shop", 1, -1, 3, -1);
    expect(stats(step(s, 8)).people).toBe(0);
    s = place(s, "water");
    expect(stats(step(s, 7)).people).toBe(0);
    s = step(s, 7.5);
    expect(stats(s).people).toBe(24);
    expect(stats(s).business).toBe(1680);
    s = step(s, 7.5);
    expect(stats(s).town).toBe(5);
    expect(stats(s).wood).toBe(1);
    s = step(s, 7.5);
    expect(stats(s).mixed).toBe(5);
    s = place(s, "police", -2, 1);
    s = place(s, "clinic", 2, 1);
    s = place(s, "signal");
    expect(valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  });
test("April annual assessment only once", () => {
  let s = place(place(create(), "water"), "home", -1, -1);
  s = step(s, 8);
  s.hour = 90 * 24 - 1;
  const m = stats(s),
    a = step(s, 1);
  expect(a.cash - s.cash).toBe(m.net + 1500);
  expect(step(a, 24).cash - a.cash).toBe(m.net);
});
test("higher taxes suppress demand and residents drive retail", () => {
  expect(demand(0, 0, [15, 7, 7, 7, 7])[0]).toBeLessThan(
    demand(0, 0, [0, 7, 7, 7, 7])[0],
  );
  expect(demand(60, 0, [7, 7, 7, 7, 7])[1]).toBeGreaterThan(
    demand(0, 0, [7, 7, 7, 7, 7])[1],
  );
});
test("no road no move-in and invalid save rejected", () => {
  const s = step(place(place(create(), "water"), "home", -4, 3), 10);
  expect(stats(s).people).toBe(0);
  expect(valid({ ...s, cash: -1 })).toBe(false);
});
test("level reward once", () => {
  const s = create(1);
  s.water = true;
  for (let z = 1; z <= 13; z++)
    for (let x = 80; x < 112; x++)
      s.cells[x + "," + z] = {
        x,
        z,
        age: 8,
        tier: z % 3 ? 1 : 0,
        kind: z % 3 ? "home" : "soi",
      };
  const next = step(s, 0.5);
  expect(next.level).toBe(2);
  expect(next.cash).toBe(s.cash + 10000000);
  expect(step(next, 0.5).cash).toBe(next.cash);
});

test("districts are bought one at a time at a rising price", async () => {
  const { buyLand, buyable, landPrice, owns } = await import("./territory");
  const s = { ...create(0), cash: 1e12 };
  const [cx, cz] = r.starts[0];
  expect(owns(s, cx, cz)).toBe(true);
  expect(owns(s, cx + 60, cz)).toBe(false);
  const options = buyable(s);
  expect(options.length).toBe(4);
  expect(buyLand(s, 0)).toBe("invalid");
  const first = landPrice(s),
    a = buyLand(s, options[0]);
  expect(typeof a).toBe("object");
  if (typeof a === "string") return;
  expect(a.cash).toBe(s.cash - first);
  expect(landPrice(a)).toBeGreaterThan(first);
  expect(buyLand({ ...a, cash: 1 }, buyable(a)[0])).toBe("poor");
  expect(valid(JSON.parse(JSON.stringify(a)))).toBe(true);
  expect(valid({ ...a, owned: [] })).toBe(false);
});
