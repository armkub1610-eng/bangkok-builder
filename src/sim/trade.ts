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

export type Ledger = {
  item: string;
  made: number;
  demand: number;
  imported: number;
  exported: number;
  importCost: number;
  exportIncome: number;
};
export function trade(s: City, shops: number) {
  const rate = baht(s.hour).shift,
    flooded = active(s).some((a) => a.kind === "flood"),
    mills = count(s, "mill"),
    houses = count(s, "warehouse"),
    port = count(s, "riverport"),
    farmsRaw = count(s, "farm") * t.farm.yield * (harvest(s.hour) ? 1 + t.harvestBoost : 1) * (flooded ? 0 : 1),
    rice = mills ? Math.min(farmsRaw, mills * t.mill.capacity) : farmsRaw * t.rawShare,
    goods = count(s, "factory") * t.factory.yield,
    ledger: Ledger[] = [];
  let importCost = 0, exportIncome = 0, exportedUnits = 0, importedUnits = 0;
  let portRoom = port * t.portCapacity;
  const make: Record<string, number> = { rice, goods },
    storage: Record<string, number> = { rice: Infinity, goods: houses * t.warehouse.capacity };
  for (const item of t.items) {
    const need = shops * t.demand[item as "rice" | "goods"],
      made = make[item],
      used = Math.min(need, made),
      imported = need - used,
      price = t.price[item as "rice" | "goods"],
      exportable = Math.min(made - used, storage[item], portRoom),
      cost = Math.round(imported * price * (1 + t.importMarkup) * (1 - rate)),
      income = Math.round(exportable * price * (1 - rate * t.baht.export));
    portRoom -= exportable;
    importCost += cost;
    exportIncome += income;
    exportedUnits += exportable;
    importedUnits += imported;
    ledger.push({ item, made, demand: need, imported, exported: exportable, importCost: cost, exportIncome: income });
  }
  const totalNeed = ledger.reduce((n, l) => n + l.demand, 0);
  return {
    ledger,
    importCost,
    exportIncome,
    // City income: export tax and port fees on every unit moved.
    cityIncome: Math.round(exportIncome * t.exportTax + exportedUnits * t.portFee * (port ? 1 : 0)),
    // Importing makes shops pay more, so they earn (and pay tax on) less.
    importShare: totalNeed ? importedUnits / totalNeed : 0,
    balance: exportIncome - importCost,
    rate,
    port,
    exportedUnits,
    importedUnits,
  };
}
export const validTrade = (s: { ppp?: unknown }) => s.ppp === undefined || typeof s.ppp === "boolean";
