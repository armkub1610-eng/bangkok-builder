import {
  finance as f,
  cityRules as r,
  services as b,
  time,
  trade as t,
} from "../config/balance";

import type { City, Cell } from "./city";

export type Loan = {
  kind: string;
  principal: number;
  rate: number;
  left: number;
  term: number;
};
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

// Central bank rate by quarter of the game year. It is a pure function of the date so a
// saved game never stores it. A rise lowers home demand and raises new loan rates.
export function climate(hour: number) {
  const quarter = Math.floor(hour / time.day / (r.days / 4));
  let h = (quarter * 2654435761) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  const rate = f.climate.base + f.climate.steps[h % f.climate.steps.length];
  return { quarter, rate, shift: rate - f.climate.base };
}

export const outstanding = (s: City) =>
  (s.loanBook ?? []).reduce((n, l) => n + l.principal, 0) + s.debt;

// Budget cost base by department: monthly for buildings, annual road upkeep per day.
export function departments(s: City) {
  const out: Record<string, number> = { safety: 0, health: 0, education: 0, roads: 0 };
  for (const c of Object.values(s.cells)) {
    const m = (kind: string) => b.monthly[kind as keyof typeof b.monthly] || 0;
    if (c.kind === "police") out.safety += r.policeMonthly;
    if (c.kind === "clinic") out.health += r.clinicMonthly;
    if (["fire", "station", "brigade"].includes(c.kind)) out.safety += m(c.kind);
    if (c.kind === "hospital") out.health += m(c.kind);
    if (c.kind === "school" || c.kind === "secondary") out.education += m(c.kind);
    if (["soi", "road", "avenue", "boulevard", "expressway"].includes(c.kind))
      out.roads += (r.prices[c.kind as keyof typeof r.prices] * r.roadAnnual) / r.days * r.month;
  }
  return out;
}
// Daily extra cost (or saving) from funding a department above or below 100%.
export function budgetDelta(s: City) {
  let sum = 0;
  for (const [dept, monthly] of Object.entries(departments(s)))
    sum += (monthly * ((s.budget?.[dept] ?? f.budget.start) - f.budget.start)) / r.percent / r.month;
  return Math.round(sum);
}

// Occupancy of a city-owned rental. Demand is people nearby, price above market loses tenants.
export function occupancy(
  s: City,
  c: Cell,
  people: { x: number; z: number; size: number }[],
  shops: Cell[],
) {
  const spec = f.rentals[c.kind];
  if (!spec) return 0;
  const near = <T extends { x: number; z: number }>(list: T[], range: number) =>
    list.filter((p) => Math.hypot(p.x - c.x, p.z - c.z) <= range);
  let demand: number;
  if (c.kind === "parking")
    demand = Math.min(1, near(shops, spec.radius).length / spec.people);
  else {
    const crowd = near(people, spec.radius).reduce((n, p) => n + p.size, 0);
    demand = Math.min(1, crowd / spec.people);
    if (c.kind === "rowhouse") {
      const major = [
        [c.x - 1, c.z],
        [c.x + 1, c.z],
        [c.x, c.z - 1],
        [c.x, c.z + 1],
      ].some(([x, z]) => ["main", "avenue", "boulevard"].includes(s.cells[x + "," + z]?.kind ?? ""));
      if (!major) demand *= 0.4;
    }
  }
  const pct = c.rent ?? r.percent,
    price = pct <= r.percent ? 1 : clamp(1 - (f.rentSlope * (pct - r.percent)) / r.percent, 0, 1);
  return demand * price * (worn(c) ? t.renovate.occupancy : 1);
}
// A city-owned rental older than 20 game years loses tenants until it is renovated.
export const worn = (c: Cell) => c.age >= t.renovate.years * r.days * time.day;
export const renovationCost = (c: Cell) => Math.round((r.prices[c.kind as keyof typeof r.prices] || 0) * t.renovate.share);
export function renovate(s: City, id: string): City {
  const c = s.cells[id];
  if (!c || !f.rentals[c.kind] || !worn(c)) return s;
  const cost = renovationCost(c);
  if (s.mode !== r.free && s.cash < cost) return s;
  return { ...s, cash: s.mode === r.free ? s.cash : s.cash - cost, cells: { ...s.cells, [id]: { ...c, age: 0 } } };
}
// Daily income of one rental in THB.
export function rentalIncome(occ: number, c: Cell) {
  const spec = f.rentals[c.kind],
    pct = (c.rent ?? r.percent) / r.percent;
  if (!spec) return 0;
  const perDay =
    c.kind === "parking"
      ? spec.units * spec.rent * (spec.hours ?? 1)
      : (spec.units * spec.rent) / r.month;
  return Math.round(perDay * occ * pct);
}
export function rentals(s: City, people: { x: number; z: number; size: number }[]) {
  const shops = Object.values(s.cells).filter(
    (c) => (c.kind === "shop" && c.tier) || (c.kind === "home" && c.tier === 3),
  );
  let total = 0;
  const list: { cell: Cell; occ: number; income: number }[] = [];
  for (const c of Object.values(s.cells)) {
    if (!f.rentals[c.kind]) continue;
    const occ = occupancy(s, c, people, shops),
      income = rentalIncome(occ, c);
    total += income;
    list.push({ cell: c, occ, income });
  }
  return { total, list };
}

// Annual sign tax: a fee per shop, multiplied when billboards are allowed.
export const signTax = (s: City, shops: number) =>
  shops * f.sign.fee * (s.billboards ? f.sign.billboard : 1);

// Credit rating from debt against income, cash reserve, emergency borrowing and happiness.
export function rating(s: City, dailyRevenue: number, dailyCost: number, mood: number) {
  const yearly = Math.max(1, dailyRevenue * r.days),
    debt = outstanding(s) / yearly,
    reserve = Math.max(0, s.cash) / Math.max(1, dailyCost),
    points =
      100 -
      Math.min(60, debt * 30) +
      Math.min(15, reserve / 10) -
      s.loans * 10 +
      (mood - 50) * 0.3,
    index = f.ratingCuts.findIndex((cut) => points >= cut);
  return { points, index: index < 0 ? f.rating.length - 1 : index, grade: f.rating[index < 0 ? f.rating.length - 1 : index] };
}
export const loanRate = (kind: string, index: number, shift: number) => {
  const [lo, hi] = f.loans[kind].min;
  return +(lo + ((hi - lo) * index) / (f.rating.length - 1) + Math.max(0, shift) * 0.5).toFixed(2);
};
export const loanLimit = (dailyRevenue: number) =>
  Math.round(dailyRevenue * r.days * f.limitYears);

export function borrow(
  s: City,
  kind: string,
  amount: number,
  ctx: { revenue: number; cost: number; mood: number },
): City | string {
  const spec = f.loans[kind];
  if (!spec) return "invalid";
  if (s.level < spec.level) return "lockedLevel";
  if (!Number.isFinite(amount) || amount < f.minLoan) return "invalid";
  if (outstanding(s) + amount > loanLimit(ctx.revenue)) return "limit";
  const grade = rating(s, ctx.revenue, ctx.cost, ctx.mood),
    rate = loanRate(kind, grade.index, climate(s.hour).shift),
    loan: Loan = { kind, principal: amount, rate, left: spec.term, term: spec.term };
  return { ...s, cash: s.cash + amount, loanBook: [...(s.loanBook ?? []), loan] };
}
export function repay(s: City, index: number): City | string {
  const book = s.loanBook ?? [],
    l = book[index];
  if (!l) return "invalid";
  const price = Math.round(l.principal * (1 + f.earlyFee));
  if (s.cash < price) return "poor";
  return { ...s, cash: s.cash - price, loanBook: book.filter((_, i) => i !== index) };
}
// One day of interest and repayment. Short loans repay in full at maturity, project and
// bond loans amortise evenly. Emergency debt carries its own interest rate.
export function service(s: City) {
  const book = s.loanBook ?? [],
    next: Loan[] = [];
  let paid = 0;
  for (const l of book) {
    paid += (l.principal * l.rate) / 100 / r.days;
    const due =
      l.kind === "short"
        ? l.left <= 1
          ? l.principal
          : 0
        : l.principal / Math.max(1, l.left);
    const left = l.left - 1,
      principal = l.principal - due;
    paid += due;
    if (left > 0 && principal > 0.5) next.push({ ...l, left, principal });
  }
  paid += (s.debt * f.emergencyRate) / 100 / r.days;
  return { paid: Math.round(paid), book: next };
}
// Daily cost of carrying all debt, shown in the money panel.
export const interestDaily = (s: City) =>
  Math.round(
    ((s.loanBook ?? []).reduce((n, l) => n + l.principal * l.rate, 0) / 100 +
      (s.debt * f.emergencyRate) / 100) /
      r.days,
  );
export function validEconomy(s: City) {
  const ok = (n: unknown, lo: number, hi: number) =>
    typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;
  if (s.loanBook !== undefined) {
    if (!Array.isArray(s.loanBook) || s.loanBook.length > 40) return false;
    for (const l of s.loanBook)
      if (
        !l ||
        !Object.hasOwn(f.loans, l.kind) ||
        !ok(l.principal, 0, 1e13) ||
        !ok(l.rate, 0, 30) ||
        !ok(l.left, 0, 20000) ||
        !ok(l.term, 1, 20000)
      )
        return false;
  }
  if (s.budget !== undefined) {
    if (!s.budget || typeof s.budget !== "object") return false;
    for (const [k, v] of Object.entries(s.budget))
      if (!f.budget.depts.includes(k) || !ok(v, f.budget.min, f.budget.max)) return false;
  }
  if (s.billboards !== undefined && typeof s.billboards !== "boolean") return false;
  if (s.law !== undefined && typeof s.law !== "boolean") return false;
  if (s.hotel !== undefined && !ok(s.hotel, 0, f.law.max)) return false;
  return true;
}
export const validRent = (c: Cell) =>
  c.rent === undefined ||
  (Number.isFinite(c.rent) && c.rent >= f.rentMin && c.rent <= f.rentMax);
