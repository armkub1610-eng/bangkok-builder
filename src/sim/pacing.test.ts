import { expect, test } from "vitest";
import { create, build, step, stats, type Tool } from "./city";
import { pacing, cityRules as r, time } from "../config/balance";
for (let site = 0; site < r.starts.length; site++)
  test("starter cash recovery at 3x, site " + site, () => {
    let s = create(site);
    const [x, z] = r.starts[site];
    function place(tool: Tool, i = 0, j = 0, u = i, v = j) {
      const next = build(s, { tool, a: [x + i, z + j], b: [x + u, z + v] });
      if (!next) throw Error(tool);
      s = next;
    }
    place("soi", 0, 0, 0, -4);
    place("home", -6, -1, -1, -1);
    place("shop", 1, -1, r.starterShops, -1);
    place("water");
    place("police", -2, 1);
    place("clinic", 2, 1);
    place("signal");
    for (let i = 0; i < 3; i++) s = step(s, r.delay);
    const m = stats(s),
      seconds = (Math.ceil(r.prices.soi / m.net) * time.day) / time.normal;
    expect(m.net).toBeGreaterThan(0);
    expect(seconds).toBeGreaterThanOrEqual(pacing.minSeconds);
    expect(seconds).toBeLessThanOrEqual(pacing.maxSeconds);
  });
test("25 calendar years at 3x span about twenty real hours", () => {
  expect((pacing.years * r.days * time.day) / time.normal / 3600).toBeCloseTo(
    20,
    0,
  );
});
test("a working level-one neighbourhood can fund a pocket park in 2–3 minutes", () => {
  const s = create(1, 1, false);
  s.water = true;
  for (let row = 0; row < 5; row++) {
    const z = 3 + row * 3;
    for (let x = 80; x < 102; x++) {
      s.cells[x + "," + z] = { x, z, kind: "road", tier: 0, age: 0 };
      for (const side of [-1, 1]) {
        const j = z + side;
        s.cells[x + "," + j] = {
          x,
          z: j,
          kind: side === 1 && x < 93 ? "shop" : "home",
          tier: side === 1 && x < 93 ? 1 : 2,
          age: 24,
        };
      }
    }
  }
  const m = stats(s),
    seconds = (Math.ceil(r.prices.park / m.net) * time.day) / time.normal;
  expect(m.people).toBeLessThan(r.levelPeople);
  expect(seconds).toBeGreaterThanOrEqual(pacing.minSeconds);
  expect(seconds).toBeLessThanOrEqual(pacing.maxSeconds);
});
