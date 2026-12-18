import { medals as k, cityRules as r, time, progress as p } from "../config/balance";
import type { City } from "./city";
import { date, stats } from "./city";
import type { report } from "./services";
import { outstanding } from "./economy";
import { tourism } from "../config/balance";
import { balanceIndex } from "./insight";
import { crimeRate } from "./justice";

type Info = ReturnType<typeof report>;
type Stats = ReturnType<typeof stats>;
export type Medal = { key: string; day: number };

// One rule per medal. A challenge (flood, comeback, clean air) looks at recent history.
export function earned(s: City, info: Info, m: Stats): string[] {
  const day = Math.floor(s.hour / time.day),
    L = k.list,
    log = s.eventLog ?? [],
    lastFlood = log.filter((e) => e.kind === "flood").at(-1),
    stations = Object.values(s.cells).filter((c) => tourism.rail.kinds.includes(c.kind)).length,
    out: string[] = [];
  if (m.people >= L.first.people) out.push("first");
  if (m.people >= L.town.people) out.push("town");
  if (stations >= L.rail10.stations) out.push("rail10");
  if (stations >= L.rail100.stations) out.push("rail100");
  if (outstanding(s) === 0 && m.people >= L.debtFree.people && day >= L.debtFree.days) out.push("debtFree");
  if (s.level >= L.dryYear.level && day >= L.dryYear.days && (!lastFlood || day - lastFlood.day >= L.dryYear.days)) out.push("dryYear");
  if ((s.tourists ?? 0) >= L.tourists.count) out.push("tourists");
  if (balanceIndex(s, info, m).index >= L.balance.index) out.push("balance");
  if (m.people >= L.safe.people && crimeRate(s, info) <= L.safe.crime) out.push("safe");
  if (date(s.hour).getUTCMonth() === L.clean.month && info.parts[3] >= L.clean.env) out.push("clean");
  // Comeback: the history once showed negative cash and the city now has money and no debt.
  if (s.level >= L.comeback.level && (s.history ?? []).some((h) => h.cash < 0) && s.cash > 0 && outstanding(s) === 0) out.push("comeback");
  // Flood recovery: mood is back up within 60 days after the latest flood.
  if (lastFlood && day - lastFlood.day <= L.flood.within && day - lastFlood.day >= 1 && m.mood >= L.flood.mood && s.cash > 0) out.push("flood");
  if (s.level >= L.world.level) out.push("world");
  return out;
}
// New medals today: returns the updated list plus the keys earned now.
export function award(s: City, got: string[], day: number) {
  const have = new Set((s.medals ?? []).map((q) => q.key)),
    fresh = got.filter((g) => !have.has(g));
  return { medals: [...(s.medals ?? []), ...fresh.map((key) => ({ key, day }))], fresh };
}
export const validMedals = (s: { medals?: unknown; ended?: unknown }) =>
  (s.medals === undefined ||
    (Array.isArray(s.medals) &&
      s.medals.length <= k.order.length &&
      s.medals.every((m) => m && k.order.includes(m.key) && Number.isFinite(m.day) && m.day >= 0))) &&
  (s.ended === undefined || (typeof s.ended === "number" && Number.isFinite(s.ended) && s.ended >= 0));
void r;
void p;
