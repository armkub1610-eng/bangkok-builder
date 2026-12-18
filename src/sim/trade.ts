import { farmSeason } from "./products";
import { trade as t, cityRules as r, time } from "../config/balance";
import type { City } from "./city";
import { date } from "./city";
import { active } from "./events";

const count = (s: City, kind: string) => Object.values(s.cells).filter((c) => c.kind === kind).length;
// The baht against world money, by quarter. A strong baht (positive) makes imports cheaper and
// exports and tourists fewer; a weak baht does the opposite. A pure function of the date.
export function baht(hour: number) {
  const quarter = Math.floor(hour / time.day / (r.days / 4));
  let h = (quarter * 40503 + 12345) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  const shift = t.baht.steps[(h >>> 7) % t.baht.steps.length];
  return { quarter, shift, label: shift > 0 ? "strong" : shift < 0 ? "weak" : "flat" };
}
export const harvest = (hour: number) => t.harvestMonths.includes(date(hour).getUTCMonth());
export const dealActive = (s: City) => (s.deal ?? 0) > s.hour;

export type Ledger = {
  item: string;
  made: number;
  demand: number;
  imported: number;
  exported: number;
  importCost: number;
  exportIncome: number;
};
// Units each producer type makes per day, with harvest, flood and the mill rule applied.
export function made(s: City) {
  const flooded = active(s).some((a) => a.kind === "flood"),
    out: Record<string, number> = {};
  for (const [kind, p] of Object.entries(t.producers)) {
    // Skilled factories need educated workers: no university, no output.
    let n = count(s, kind) * p.yield * (t.skilled.includes(kind) && !count(s, "university") ? 0 : 1);
    if (kind === "farm") {
      n *= (harvest(s.hour) ? 1 + t.harvestBoost : 1) * (flooded ? 0 : 1) * farmSeason(s.hour);
      const mills = count(s, "mill");
      n = mills ? Math.min(n, mills * t.mill.capacity) : n * t.rawShare;
    }
    out[p.item] = (out[p.item] ?? 0) + n;
  }
  return out;
}
export function trade(s: City, shops: number) {
  const rate = baht(s.hour).shift,
    make = made(s),
    houses = count(s, "warehouse"),
    room: Record<string, number> = Object.fromEntries(Object.entries(t.channels).map(([k, c]) => [k, count(s, k) * c.cap])),
    deal = dealActive(s),
    ledger: Ledger[] = [];
  let importCost = 0, exportIncome = 0, fees = 0, exportedUnits = 0, importedUnits = 0;
  const stored = houses * t.warehouse.capacity;
  let storeLeft = stored;
  for (const item of t.items) {
    const need = shops * (t.demand[item] ?? 0),
      have = make[item] ?? 0,
      used = Math.min(need, have),
      imported = need - used,
      price = t.price[item];
    let surplus = have - used;
    if (t.stored.includes(item)) {
      surplus = Math.min(surplus, storeLeft);
      storeLeft -= surplus;
    }
    let exported = 0;
    if (item === "digital") exported = surplus;
    else
      for (const [ch, c] of Object.entries(t.channels)) {
        if (!c.items.includes(item) || surplus <= 0) continue;
        const take = Math.min(surplus, room[ch]);
        room[ch] -= take;
        surplus -= take;
        exported += take;
        fees += take * c.fee;
      }
    const cost = Math.round(imported * price * (1 + t.importMarkup) * (1 - rate)),
      income = Math.round(exported * price * (1 - rate * t.baht.export) * (item === "seafood" && deal ? 1 + t.dealBoost : 1));
    importCost += cost;
    exportIncome += income;
    exportedUnits += exported;
    importedUnits += imported;
    ledger.push({ item, made: have, demand: need, imported, exported, importCost: cost, exportIncome: income });
  }
  const totalNeed = ledger.reduce((n, l) => n + l.demand, 0),
    green = s.greenBelt ? count(s, "farm") * t.green.cost : 0;
  return {
    ledger,
    importCost,
    exportIncome,
    // City income: export tax and channel fees on every unit moved, less the green belt's lost tax.
    cityIncome: Math.round(exportIncome * t.exportTax + fees - green),
    importShare: totalNeed ? importedUnits / totalNeed : 0,
    balance: exportIncome - importCost,
    rate,
    port: Object.keys(t.channels).reduce((n, k) => n + count(s, k), 0),
    exportedUnits,
    importedUnits,
    deal,
    green,
  };
}
// Trucks: every producer sends its units to the nearest shop on real roads; a truck ban at peak
// hours cuts the load but slows business. Used by the traffic plan.
export const freightPersons = (units: number, banned: boolean, boat = false) =>
  units * t.freight.perUnit * (banned ? t.freight.ban : 1) * (boat ? t.freightBoat.cut : 1);
export const producerKinds = () => Object.keys(t.producers).filter((k) => k !== "techoffice");
// Farmland near many homes is sold to developers each year unless a green belt protects it.
export function sprawl(s: City): string[] {
  if (s.greenBelt) return [];
  const homes = Object.values(s.cells).filter((c) => c.kind === "home" && c.tier > 0);
  return Object.values(s.cells)
    .filter((c) => c.kind === "farm" && homes.filter((h) => Math.hypot(h.x - c.x, h.z - c.z) <= t.green.radius).length >= t.green.homes)
    .map((c) => c.x + "," + c.z);
}
// Households priced out of homes become informal settlements.
export const informal = (burdened: number) => Math.floor(burdened / t.informal.per);
export const validTrade = (s: { ppp?: unknown; deal?: unknown; greenBelt?: unknown }) =>
  (s.ppp === undefined || typeof s.ppp === "boolean") &&
  (s.greenBelt === undefined || typeof s.greenBelt === "boolean") &&
  (s.deal === undefined || (typeof s.deal === "number" && Number.isFinite(s.deal) && s.deal >= 0));
