import { cityRules as r } from "../config/balance";
import { climate } from "./economy";
import { demand, type Cell, type City, stats } from "./city";
import {
  frontage,
  report,
  personal,
  type Issue,
  type Resident,
} from "./services";

// What a tapped building tells the player. Pure: the UI only formats it.
export type Look = "wood" | "town" | "shophouse" | "flat" | "shop" | "empty";
export function look(c: Cell): Look | undefined {
  if (c.kind === "home")
    return (
      (["empty", "wood", "town", "shophouse"] as Look[])[c.tier] ?? "empty"
    );
  if (c.kind === "flat") return c.tier ? "flat" : "empty";
  if (c.kind === "shop") return c.tier ? "shop" : "empty";
  return undefined;
}
export type Reason =
  | "road"
  | "power"
  | "water"
  | "jobs"
  | "buyers"
  | "tax"
  | "services"
  | "delay"
  | "connect";
function vacancy(
  s: City,
  c: Cell,
  a: ReturnType<typeof report>,
  m: ReturnType<typeof stats>,
): Reason {
  const streets = frontage(s, c);
  if (!streets.length) return "road";
  if (!s.water && !a.supply.count.plant) return "connect";
  if (!a.supply.power) return "power";
  if (!a.supply.water) return "water";
  if (c.kind === "flat")
    return ["school", "clinic", "police"].every((k) =>
      streets.some((n) => a.maps[k].has(n.x + "," + n.z)),
    )
      ? "delay"
      : "services";
  const i = Number(c.kind === "shop");
  if (m.demand[i] > 0) return "delay";
  const noTax = demand(
    m.people,
    m.shops,
    s.rates.map(() => 0),
    climate(s.hour).shift,
  );
  if (s.rates[i] > 0 && noTax[i] > 0) return "tax";
  return i ? "buyers" : "jobs";
}
export type Info = {
  reason?: Reason;
  look: Look;
  people: number;
  jobs: number;
  incomeTax: number;
  salesTax: number;
  rent: number;
  mood?: number;
  issues: Issue[];
  burdened: boolean;
};
export function inspect(
  s: City,
  c: Cell,
  analysis = report(s),
  m = stats(s, analysis),
): Info | undefined {
  const l = look(c);
  if (!l) return undefined;
  const p: Resident | undefined = analysis.people.find(
      (x) => x.x === c.x && x.z === c.z,
    ),
    people = p?.size ?? 0,
    shopLike = l === "shop" || l === "shophouse";
  return {
    look: l,
    reason: l === "empty" ? vacancy(s, c, analysis, m) : undefined,
    people,
    jobs: shopLike ? r.shopJobs : 0,
    incomeTax: Math.round((people * r.wage * s.rates[0]) / r.percent),
    salesTax: shopLike
      ? Math.round(
          ((l === "shophouse" ? r.shophouseSales : r.sales) * s.rates[1]) /
            r.percent,
        )
      : 0,
    rent: p?.rent ?? 0,
    mood: p ? personal(p, 0).mood : undefined,
    issues: p?.issues ?? [],
    burdened: p?.burdened ?? false,
  };
}
export const legend: Look[] = ["wood", "town", "shophouse", "flat", "shop"];
