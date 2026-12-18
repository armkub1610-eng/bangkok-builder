import { test, expect } from "vitest";
import { specialities, quality, unitPrice, chain, bank, season, farmSeason, hazeSeason, investCost, demandBoost, validProducts } from "./products";
import { rollFor, roll, goodKinds, apply } from "./events";
import { create, step, valid, type Cell } from "./city";
import { report } from "./services";
import { products as k, events as e, cityRules as r, world as w } from "../config/balance";

const cell = (x: number, z: number, kind: string): Record<string, Cell> => ({ [x + "," + z]: { x, z, kind, tier: 0, age: 0 } as Cell });
const many = (kind: string, n: number, z: number) => Object.assign({}, ...Array.from({ length: n }, (_, i) => cell(i - 110, z, kind)));
const hourOf = (month: number) => Date.UTC(r.year, month, 15) / 36e5 - Date.UTC(r.year, 0, 1) / 36e5;

test("every district has one or two specialities from the four categories", () => {
  const count = (w.size / w.district) ** 2,
    cats = new Set<string>();
  for (let d = 0; d < count; d++) {
    const list = specialities(d);
    expect(list.length).toBeGreaterThanOrEqual(1);
    expect(list.length).toBeLessThanOrEqual(2);
    expect(new Set(list).size).toBe(list.length);
    list.forEach((p) => cats.add(p.cat));
  }
  expect([...cats].sort()).toEqual(["cloth", "food", "jewel", "ware"]);
});
test("quality rises with education and investment and lifts the price", () => {
  expect(quality(0)).toBe(1);
  expect(quality(40)).toBe(2);
  expect(quality(40, 2)).toBe(4);
  expect(quality(100, 2)).toBe(k.maxQuality);
  const item = k.catalog[0];
  expect(unitPrice(item, 1)).toBe(item.price);
  expect(unitPrice(item, 5)).toBe(item.price * 2);
  expect(investCost(0)).toBe(k.invest.cost);
  expect(investCost(1)).toBe(k.invest.cost * 2);
  expect(investCost(k.invest.max)).toBeUndefined();
});
test("product chain: raw material, workshop, sale, export, and buying from outside", () => {
  // District 0 (top-left corner) makes specialities(0).
  const [a, b] = specialities(0),
    shop = cell(-118, -118, "workshop");
  // No outlets and no port: goods are made but nothing sells; all raw material is bought outside.
  const idle = chain(shop, 0);
  expect(idle.lines.map((l) => l.item.key)).toEqual([a.key, b.key]);
  expect(idle.lines[0].made).toBe(k.perWorkshop / 2);
  expect(idle.lines[0].bought).toBe(k.perWorkshop / 2);
  expect(idle.lines[0].sold + idle.lines[0].exported).toBe(0);
  expect(idle.profit).toBeLessThan(0);
  // A market sells them: profit turns positive.
  const sold = chain({ ...shop, ...cell(-117, -118, "market") }, 0);
  expect(sold.lines[0].sold).toBe(k.perWorkshop / 2);
  expect(sold.profit).toBeGreaterThan(0);
  // Local raw material is cheaper than buying outside.
  const local = chain({ ...shop, ...cell(-117, -118, "market"), ...cell(-116, -118, a.raw), ...cell(-115, -118, b.raw) }, 0);
  expect(local.lines[0].bought).toBe(0);
  expect(local.profit).toBeGreaterThan(sold.profit);
  // Demand is limited by outlets; a port exports the rest at a lower price.
  const five = { ...many("workshop", 5, -118), ...cell(-100, -118, "market") },
    capped = chain(five, 0),
    shipped = chain({ ...five, ...cell(-99, -118, "pier") }, 0),
    total = (key: "sold" | "exported" | "unsold") => (x: typeof capped) => x.lines.reduce((n, l) => n + l[key], 0);
  expect(total("sold")(capped)).toBe(k.perOutlet);
  expect(total("unsold")(capped)).toBe(5 * k.perWorkshop - k.perOutlet);
  expect(total("exported")(shipped)).toBe(5 * k.perWorkshop - k.perOutlet);
  expect(shipped.profit).toBeGreaterThan(capped.profit);
  // Tourists and festivals raise demand; better quality raises the price.
  expect(total("sold")(chain(five, 0, 0, demandBoost(true, true)))).toBe(Math.round(k.perOutlet * (1 + k.touristBoost + k.festivalBoost)));
  expect(chain({ ...shop, ...cell(-117, -118, "market") }, 100, 2).profit).toBeGreaterThan(sold.profit);
});
test("profit is banked daily and paid on the first of the month", () => {
  const mid = bank(undefined, 1000, hourOf(3)),
    more = bank(mid.sales, 500, hourOf(3) + 24);
  expect(mid.paid).toBe(0);
  expect(more.sales.month).toBe(1500);
  const first = Date.UTC(r.year, 4, 1) / 36e5 - Date.UTC(r.year, 0, 1) / 36e5,
    paid = bank(more.sales, 200, first);
  expect(paid.paid).toBe(1700);
  expect(paid.sales).toEqual({ month: 0, last: 1700, year: 1700 });
  expect(bank({ month: -900 }, 100, first).paid).toBe(0);
  expect(validProducts({ products: paid.sales })).toBe(true);
  expect(validProducts({ products: { invest: 9 } })).toBe(false);
  expect(validProducts({ products: "x" })).toBe(false);
  expect(validProducts({})).toBe(true);
});
test("a city with a workshop and a market earns product income on the first of the month", () => {
  const s = create(0, 1, true, true),
    first = Date.UTC(r.year, 1, 1) / 36e5 - Date.UTC(r.year, 0, 1) / 36e5;
  Object.assign(s.cells, cell(-118, -118, "workshop"), cell(-117, -118, "market"));
  let c = { ...s, hour: first - 49 };
  c = step(c, 24);
  expect(c.products?.month).toBeGreaterThan(0);
  const before = c.products!.month!;
  c = step(c, 24);
  const paidDay = step(c, 24);
  expect(paidDay.products?.last).toBeGreaterThan(before);
  expect(paidDay.products?.month).toBe(0);
  expect(paidDay.news?.some((n) => n.text.includes("สินค้าชุมชน"))).toBe(true);
  expect(valid(JSON.parse(JSON.stringify(paidDay)))).toBe(true);
  expect(create().products).toBeUndefined();
});
test("seasons: rain lifts farms, the hot months cut them and add haze", () => {
  expect(season(hourOf(6))).toBe("rainy");
  expect(season(hourOf(11))).toBe("cool");
  expect(season(hourOf(0))).toBe("cool");
  expect(season(hourOf(3))).toBe("hot");
  expect(farmSeason(hourOf(6))).toBe(1.2);
  expect(farmSeason(hourOf(3))).toBe(0.8);
  expect(farmSeason(hourOf(0))).toBe(1);
  expect(hazeSeason(hourOf(3))).toBe(k.season.hotHaze);
  expect(hazeSeason(hourOf(6))).toBe(0);
});
test("event odds follow the difficulty: easy 60/40, normal 50/50, hard 40/60 good to bad", () => {
  const good = new Set(goodKinds());
  expect(good.size).toBeGreaterThan(0);
  const share = (mode: number) => {
    let g = 0,
      n = 0;
    for (let d = 0; d < 40000; d++) {
      const base = roll(d, 5);
      if (!base || e.kinds[base].big) continue;
      n++;
      if (good.has(rollFor(d, 5, mode)!)) g++;
    }
    return g / n;
  };
  expect(share(0)).toBeCloseTo(0.6, 1);
  expect(share(1)).toBeCloseTo(0.5, 1);
  expect(share(2)).toBeCloseTo(0.4, 1);
  // Big events are never swapped, and a good event pays its gain and has a duration.
  for (let d = 0; d < 3000; d++) {
    const base = roll(d, 5);
    if (base && e.kinds[base].big) expect(rollFor(d, 5, 0)).toBe(base);
  }
  const s = create(),
    hit = apply(s, "sponsor", 3, report(s));
  expect(hit.cash - s.cash).toBe(e.kinds.sponsor.gain);
  expect(hit.events?.[0].until).toBe(s.hour + e.kinds.sponsor.hours);
  expect(valid(hit)).toBe(true);
});
