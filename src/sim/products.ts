import { products as k, progress as p, time } from "../config/balance";
import type { City, Cell } from "./city";
import { date } from "./city";
import { district } from "./land";

// Community products: each district has one or two specialities. Raw-material buildings feed
// workshops; the goods sell at markets, malls and tourist spots, the rest is exported.
export type Product = (typeof k.catalog)[number];
export type Sales = { invest?: number; month?: number; last?: number; year?: number };
export type Season = "rainy" | "cool" | "hot";
export const season = (hour: number): Season => {
  const m = date(hour).getUTCMonth();
  return k.season.rainy.includes(m) ? "rainy" : k.season.hot.includes(m) ? "hot" : "cool";
};
export const farmSeason = (hour: number) => k.season.farm[season(hour)];
export const hazeSeason = (hour: number) => (season(hour) === "hot" ? k.season.hotHaze : 0);
// One or two specialities per district, fixed by the district number.
export function specialities(d: number): Product[] {
  const n = k.catalog.length,
    a = k.catalog[((d % n) + n) % n],
    b = k.catalog[(((d * 3 + 1) % n) + n) % n];
  return a === b ? [a] : [a, b];
}
// Quality 1 to 5: education lifts it, and so does money put into training.
export const quality = (education: number, invest = 0) =>
  Math.max(1, Math.min(k.maxQuality, 1 + Math.floor(education / k.educationStep) + invest));
export const unitPrice = (item: Product, q: number) => Math.round(item.price * (1 + (q - 1) * k.qualityStep));
export const investCost = (invest = 0) => (invest >= k.invest.max ? undefined : k.invest.cost * (invest + 1));
export type Line = { district: number; item: Product; made: number; local: number; bought: number; sold: number; exported: number; unsold: number; revenue: number; cost: number; profit: number };
// One day of the chain. `boost` is extra demand from tourists and festivals (0 = none).
export function chain(cells: Record<string, Cell>, education: number, invest = 0, boost = 0, hour = 0) {
  const count = (kind: string) => Object.values(cells).filter((c) => c.kind === kind).length,
    q = quality(education, invest),
    raw: Record<string, number> = {};
  for (const kind of new Set(k.catalog.map((c) => c.raw))) raw[kind] = count(kind) * k.rawPerBuilding * (kind === "farm" ? farmSeason(hour) : 1);
  const shops = k.outlets.reduce((n, kind) => n + count(kind), 0),
    port = k.ports.some((kind) => count(kind) > 0);
  let demand = Math.round(shops * k.perOutlet * (1 + boost));
  const shopsByDistrict = new Map<number, number>();
  for (const c of Object.values(cells))
    if (c.kind === "workshop") {
      const d = district(c.x + 0.5, c.z + 0.5);
      shopsByDistrict.set(d, (shopsByDistrict.get(d) ?? 0) + 1);
    }
  const lines: Line[] = [];
  for (const [d, n] of [...shopsByDistrict.entries()].sort((a, b) => a[0] - b[0])) {
    const items = specialities(d);
    for (const item of items) {
      const made = Math.round((n * k.perWorkshop) / items.length),
        local = Math.min(made, Math.floor(raw[item.raw] ?? 0)),
        bought = made - local;
      raw[item.raw] = (raw[item.raw] ?? 0) - local;
      const sold = Math.min(made, demand);
      demand -= sold;
      const exported = port ? made - sold : 0,
        price = unitPrice(item, q),
        revenue = Math.round(sold * price + exported * price * k.exportShare),
        cost = Math.round(local * item.price * k.rawCost + bought * item.price * k.importCost);
      lines.push({ district: d, item, made, local, bought, sold, exported, unsold: made - sold - exported, revenue, cost, profit: revenue - cost });
    }
  }
  return { quality: q, lines, profit: lines.reduce((sum, l) => sum + l.profit, 0) };
}
// Add today's profit to the month; on the first day of a month pay the month out.
export function bank(sales: Sales | undefined, profit: number, hour: number) {
  const first = date(hour).getUTCDate() === 1,
    month = (sales?.month ?? 0) + profit;
  if (!first) return { sales: { ...sales, month }, paid: 0 };
  const paid = Math.max(0, Math.round(month));
  return { sales: { ...sales, month: 0, last: paid, year: (sales?.year ?? 0) + paid }, paid };
}
export const demandBoost = (tourists: boolean, festival: boolean) => (tourists ? k.touristBoost : 0) + (festival ? k.festivalBoost : 0);
export function validProducts(s: { products?: unknown }) {
  const v = s.products as Sales | undefined;
  if (v === undefined) return true;
  const num = (n: unknown, lo = 0) => n === undefined || (typeof n === "number" && Number.isFinite(n) && n >= lo);
  return !!v && typeof v === "object" && !Array.isArray(v) && num(v.invest) && (v.invest ?? 0) <= k.invest.max && Number.isInteger(v.invest ?? 0) && num(v.month, -1e13) && num(v.last) && num(v.year);
}
export const dayOf = (hour: number) => Math.floor(hour / time.day);
export const workshopJobs = p.governor.work.jobs.workshop;
