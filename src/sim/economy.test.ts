import { test, expect, afterEach } from "vitest";
import { create, key, valid, stats, step, demand, build, type City, type Cell } from "./city";
import {
  borrow,
  repay,
  service,
  rating,
  climate,
  loanRate,
  loanLimit,
  occupancy,
  rentalIncome,
  outstanding,
  budgetDelta,
  signTax,
} from "./economy";
import { report } from "./services";
import { cityRules as r, finance as f, time } from "../config/balance";

const [cx, cz] = r.starts[0];
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) },
});
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
// A street with n tier-1 homes (4 people each) beside it.
function block(n: number, water = true): City {
  let s: City = { ...create(0, 1, false), water, level: 3 };
  const cs: Cell[] = [];
  for (let i = 1; i <= n; i++) {
    cs.push(cell(cx, cz - i, "soi"));
    cs.push(cell(cx - 1, cz - i, "home", 1));
    cs.push(cell(cx + 1, cz - i, "home", 1));
  }
  return put(s, ...cs);
}
const ctx = { revenue: 100000, cost: 20000, mood: 50 };
afterEach(() => {
  f.budget.vote = 40;
});

test("rental yields at full occupancy match the design table", () => {
  const year = (k: string) => {
    const c = cell(0, 0, k as Cell["kind"]);
    return rentalIncome(1, c) * r.days;
  };
  expect(year("market") / r.prices.market).toBeCloseTo(0.18, 1);
  expect(year("rowhouse") / r.prices.rowhouse).toBeCloseTo(0.072, 2);
  expect(year("socialflat") / r.prices.socialflat).toBeCloseTo(0.056, 2);
  expect(year("parking") / r.prices.parking).toBeCloseTo(0.1, 1);
});

test("a market needs people nearby and loses tenants when overpriced", () => {
  const m = cell(cx + 3, cz - 2, "market"),
    crowd = [{ x: cx, z: cz - 2, size: 2000 }],
    s = put(create(0), m);
  expect(occupancy(s, m, [], [])).toBe(0);
  expect(occupancy(s, m, crowd, [])).toBe(1);
  expect(occupancy(s, m, [{ x: cx, z: cz - 2, size: 1000 }], [])).toBe(0.5);
  const dear = { ...m, rent: 150 },
    cheap = { ...m, rent: 70 };
  expect(occupancy(s, dear, crowd, [])).toBeLessThan(1);
  expect(occupancy(s, cheap, crowd, [])).toBe(1);
  // Slightly above market earns more, far above loses.
  const earn = (pct: number) => rentalIncome(occupancy(s, { ...m, rent: pct }, crowd, []), { ...m, rent: pct });
  expect(earn(112)).toBeGreaterThan(earn(100));
  expect(earn(150)).toBeLessThan(earn(100));
  expect(earn(70)).toBeLessThan(earn(100));
});

test("city rentals add to daily income in stats", () => {
  const base = block(6),
    owned = put(base, cell(cx + 4, cz - 1, "market"));
  expect(stats(owned).rent).toBeGreaterThan(0);
  expect(stats(base).rent).toBe(0);
  expect(stats(owned).net).toBeGreaterThan(stats(base).net);
});

test("loans: limit, level lock, rate by rating, early repayment fee", () => {
  const s = { ...create(0), level: 3 };
  const a = borrow(s, "short", 10_000_000, ctx) as City;
  expect(a.cash).toBe(s.cash + 10_000_000);
  expect(a.loanBook).toHaveLength(1);
  expect(outstanding(a)).toBe(10_000_000);
  expect(borrow(s, "short", loanLimit(ctx.revenue) + 1, ctx)).toBe("limit");
  expect(borrow({ ...s, level: 1 }, "project", 10_000_000, ctx)).toBe("lockedLevel");
  expect(borrow(s, "bond", 10_000_000, ctx)).toBe("lockedLevel");
  expect(borrow(s, "short", 100, ctx)).toBe("invalid");
  expect(loanRate("short", 0, 0)).toBe(3);
  expect(loanRate("short", 5, 0)).toBe(7);
  expect(loanRate("short", 0, 1)).toBeGreaterThan(3);
  const back = repay(a, 0) as City;
  expect(back.cash).toBe(a.cash - Math.round(10_000_000 * 1.01));
  expect(back.loanBook).toHaveLength(0);
  expect(repay({ ...a, cash: 1 }, 0)).toBe("poor");
});

test("loan service charges interest daily and repays on schedule", () => {
  const s = { ...create(0), level: 3 };
  let a = borrow(s, "short", 10_000_000, ctx) as City;
  const day1 = service(a);
  expect(day1.paid).toBe(Math.round((10_000_000 * a.loanBook![0].rate) / 100 / r.days));
  const mature = { ...a, loanBook: [{ ...a.loanBook![0], left: 1 }] };
  expect(service(mature).book).toHaveLength(0);
  expect(service(mature).paid).toBeGreaterThan(10_000_000);
  const p = borrow(s, "project", 10_000_000, ctx) as City;
  const first = service(p);
  expect(first.book[0].principal).toBeLessThan(10_000_000);
  expect(first.book[0].left).toBe(p.loanBook![0].left - 1);
});

test("borrowing flows through the daily step: cash arrives, interest is paid", () => {
  let s = { ...block(3), level: 3, cash: 5_000_000 };
  s = borrow(s, "short", 10_000_000, ctx) as City;
  const day = 24;
  const a = step({ ...s, hour: 2 * day - 0.25 }, 0.5);
  const b = step({ ...{ ...s, loanBook: undefined, cash: s.cash - 10_000_000 }, hour: 2 * day - 0.25 }, 0.5);
  expect(a.cash - 10_000_000).toBeLessThan(b.cash);
  expect(a.loanBook).toHaveLength(1);
});

test("credit rating falls with debt and rises with a cash reserve", () => {
  const s = { ...create(0), level: 3, cash: 50_000_000 };
  const clean = rating(s, 100000, 20000, 60);
  const heavy = rating(
    { ...s, loanBook: [{ kind: "short", principal: 80_000_000, rate: 5, left: 300, term: 365 }] },
    100000,
    20000,
    60,
  );
  expect(clean.index).toBeLessThan(heavy.index);
  expect(clean.grade).toBe("AAA");
  expect(rating({ ...s, loans: 4 }, 100000, 20000, 60).index).toBeGreaterThan(clean.index);
  expect(f.rating).toHaveLength(6);
});

test("the central bank rate is a stable function of the date", () => {
  for (let q = 0; q < 40; q++) {
    const hour = q * 91.25 * time.day + 1,
      c = climate(hour);
    expect(c).toEqual(climate(hour));
    expect(c.rate).toBeGreaterThanOrEqual(1.5);
    expect(c.rate).toBeLessThanOrEqual(4);
  }
  const rates = new Set(Array.from({ length: 40 }, (_, q) => climate(q * 91.25 * time.day + 1).rate));
  expect(rates.size).toBeGreaterThan(2);
  expect(demand(100, 10, [7, 7, 7, 7, 7], 1)[0]).toBeLessThan(demand(100, 10, [7, 7, 7, 7, 7], 0)[0]);
});

test("department budgets change cost, happiness and the October vote", () => {
  let s = put(block(4), cell(cx + 4, cz - 2, "police"), cell(cx + 4, cz - 3, "clinic"));
  expect(budgetDelta(s)).toBe(0);
  const rich = { ...s, budget: { safety: 150 } },
    lean = { ...s, budget: { safety: 50 } };
  expect(budgetDelta(rich)).toBeGreaterThan(0);
  expect(budgetDelta(lean)).toBeLessThan(0);
  expect(stats(rich).upkeep).toBeGreaterThan(stats(s).upkeep);
  expect(report(rich).parts[4]).toBeGreaterThan(report(s).parts[4]);
  expect(report(lean).parts[4]).toBeLessThan(report(s).parts[4]);
  f.budget.vote = 101;
  const day = 24,
    oct = 273 * day;
  const voted = step({ ...rich, budget: { safety: 150, health: 120 }, hour: oct - 0.25 }, 0.5);
  expect(voted.budget).toEqual({ safety: 100, health: 100 });
  f.budget.vote = 0;
  const kept = step({ ...rich, budget: { safety: 150 }, hour: oct - 0.25 }, 0.5);
  expect(kept.budget).toEqual({ safety: 150 });
});

test("sign tax is collected in April and billboards triple it", () => {
  const s = put(block(2), cell(cx + 4, cz - 1, "shop", 1), cell(cx + 4, cz - 2, "shop", 1));
  expect(signTax(s, 2)).toBe(2 * f.sign.fee);
  expect(signTax({ ...s, billboards: true }, 2)).toBe(2 * f.sign.fee * f.sign.billboard);
  const april = 90 * 24; // 1 April is day 90
  const at = (st: City) => step({ ...st, hour: april - 0.25 }, 0.5);
  const plain = at(s),
    boards = at({ ...s, billboards: true });
  expect(boards.cash - plain.cash).toBeGreaterThan(0);
  expect(report({ ...s, billboards: true }).parts[3]).toBeLessThan(report(s).parts[3]);
});

test("parks lift land value and dumps lower it", () => {
  const s = block(4),
    park = put(s, cell(cx + 3, cz - 2, "park")),
    dump = put(s, cell(cx + 3, cz - 2, "dump"));
  expect(report(s).landIndex).toBe(1);
  expect(report(park).landIndex).toBeGreaterThan(1);
  expect(report(dump).landIndex).toBeLessThan(1);
  expect(stats(park).land).toBeGreaterThan(stats(s).land);
  expect(stats(dump).land).toBeLessThan(stats(s).land);
});

test("rent burden stops upgrades, lowers housing happiness and thins out the block", () => {
  // Tier-3 shophouse residents earn the middle class income unless school and park are near.
  const home = cell(cx - 1, cz - 1, "home", 3),
    street = cell(cx, cz - 1, "soi"),
    park = cell(cx + 3, cz - 1, "park");
  let plain = put({ ...create(0, 1, false), water: true }, street, home),
    pricey = put(plain, park);
  expect(report(plain).people[0].burdened).toBe(false);
  expect(report(pricey).people[0].burdened).toBe(true);
  expect(report(pricey).burdened).toBe(4 + 4);
  expect(report(pricey).parts[0]).toBeLessThan(report(plain).parts[0]);
  expect(stats(pricey).burdened).toBeGreaterThan(0);
  // At the month boundary a burdened home loses a tier.
  const month = f.burden * 0 + f.burdenMonth * 24;
  const moved = step({ ...pricey, hour: month - 0.25 }, 0.5);
  expect(moved.cells[key(home.x, home.z)].tier).toBeLessThan(3);
  const stays = step({ ...plain, hour: month - 0.25 }, 0.5);
  expect(stays.cells[key(home.x, home.z)].tier).toBe(3);
});

test("old saves still load and new fields are validated", () => {
  const s = create(0);
  expect(valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  const ok = { ...s, loanBook: [{ kind: "short", principal: 1e7, rate: 5, left: 100, term: 365 }], budget: { safety: 120 }, billboards: true, law: true, hotel: 2 };
  expect(valid(ok)).toBe(true);
  expect(valid({ ...ok, loanBook: [{ kind: "bogus", principal: 1, rate: 1, left: 1, term: 1 }] })).toBe(false);
  expect(valid({ ...ok, loanBook: [{ kind: "short", principal: -5, rate: 1, left: 1, term: 1 }] })).toBe(false);
  expect(valid({ ...ok, budget: { safety: 500 } })).toBe(false);
  expect(valid({ ...ok, budget: { bogus: 100 } })).toBe(false);
  expect(valid({ ...ok, hotel: 9 })).toBe(false);
  const m = put(s, { ...cell(cx + 2, cz - 1, "market"), rent: 100 });
  expect(valid(m)).toBe(true);
  expect(valid(put(s, { ...cell(cx + 2, cz - 1, "market"), rent: 400 }))).toBe(false);
});

test("city assets can be bought and are locked by level", () => {
  const s = { ...create(0), level: 1, cash: 500_000_000 },
    spot = [cx + 4, cz - 1] as [number, number];
  const place = (tool: "market" | "rowhouse" | "socialflat" | "parking", lv: number) =>
    build({ ...s, level: lv }, { tool, a: spot, b: spot });
  expect(place("market", 1)).not.toBeNull();
  expect(place("rowhouse", 1)).toBeNull();
  expect(place("rowhouse", 2)).not.toBeNull();
  expect(place("parking", 2)).toBeNull();
  expect(place("parking", 3)).not.toBeNull();
});
