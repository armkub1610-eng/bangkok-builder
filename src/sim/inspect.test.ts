import { test, expect } from "vitest";
import { create, key, valid, type City, type Cell } from "./city";
import { look, inspect, legend } from "./inspect";
import { cityRules as r } from "../config/balance";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({
  x,
  z,
  kind,
  tier,
  age: 0,
});
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: {
    ...s.cells,
    ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])),
  },
});

test("every residential tier and the shop has its own look", () => {
  expect(look(cell(0, 0, "home", 1))).toBe("wood");
  expect(look(cell(0, 0, "home", 2))).toBe("town");
  expect(look(cell(0, 0, "home", 3))).toBe("shophouse");
  expect(look(cell(0, 0, "flat", 1))).toBe("flat");
  expect(look(cell(0, 0, "shop", 1))).toBe("shop");
  expect(look(cell(0, 0, "home", 0))).toBe("empty");
  expect(look(cell(0, 0, "soi"))).toBeUndefined();
  expect(new Set(legend).size).toBe(legend.length);
});

test("info panel reports people, tax, jobs and the reason for a warning", () => {
  const home = cell(cx - 1, cz - 1, "home", 2),
    shop = cell(cx + 1, cz - 1, "shop", 1),
    s = put(
      { ...create(0, 1, false), water: true },
      cell(cx, cz - 1, "soi"),
      home,
      shop,
    );
  const h = inspect(s, home)!;
  expect(h.people).toBe(r.capacity[2]);
  expect(h.incomeTax).toBeGreaterThan(0);
  expect(h.jobs).toBe(0);
  expect(h.issues).toContain("walk");
  expect(h.mood).toBeGreaterThan(0);
  const sh = inspect(s, shop)!;
  expect(sh.jobs).toBe(r.shopJobs);
  expect(sh.salesTax).toBeGreaterThan(0);
  expect(inspect(s, cell(cx, cz - 1, "soi"))).toBeUndefined();
  expect(valid(s)).toBe(true);
});
import { civicState, report } from "./services";
import { stats, demand } from "./city";
for (const reason of [
  "road",
  "connect",
  "power",
  "water",
  "delay",
  "jobs",
  "buyers",
  "tax",
  "services",
]) {
  test("vacancy: " + reason, () => {
    const lot = cell(
      cx,
      cz - (reason === "road" ? 4 : 1),
      reason === "buyers" ? "shop" : reason === "services" ? "flat" : "home",
    );
    const s = put(create(), lot);
    s.water = reason !== "connect";
    s.civic = {
      ...civicState(),
      powerOff: reason === "power",
      waterOff: reason === "water",
    };
    const a = report(s),
      m = stats(s, a);
    if (reason === "jobs") m.people = 755;
    if (reason === "buyers") m.shops = 20;
    if (reason === "tax") {
      m.people = 200;
      s.rates[0] = 15;
    }
    m.demand = demand(m.people, m.shops, s.rates);
    expect(inspect(s, lot, a, m)?.reason).toBe(reason);
  });
}
