import { progress as p, cityRules as r, time, services as b } from "../config/balance";
import type { City } from "./city";
import { stats } from "./city";
import { report, personal, landFn } from "./services";
import { balanceIndex } from "./insight";

type Info = ReturnType<typeof report>;
type Stats = ReturnType<typeof stats>;
export type Sample = { day: number; people: number; mood: number; index: number; cash: number; output?: number };
export type Election = { day: number; won: boolean; popularity: number };

// Levels 4 to 7: population plus one quality condition (balance pillars, tourists per year).
export function pillarsMin(s: City, info: Info, m: Stats) {
  return Math.min(...Object.values(balanceIndex(s, info, m).parts));
}
export function levelGoal(s: City, info: Info, m: Stats) {
  const goal = p.next[s.level + 1];
  if (!goal) return undefined;
  const pillars = pillarsMin(s, info, m),
    tourists = s.tourists ?? 0;
  return {
    level: s.level + 1,
    name: p.names[s.level],
    goal,
    pillars,
    tourists,
    people: m.people,
    ready:
      m.people >= goal.people && pillars >= goal.pillars && tourists >= goal.tourists,
  };
}
export function promote(s: City, info: Info, m: Stats): City {
  if (s.level < 3) return s;
  const g = levelGoal(s, info, m);
  if (!g?.ready) return s;
  return { ...s, level: g.level, cash: s.cash + (s.mode === r.free ? 0 : g.goal.reward) };
}
export const popularity = (mood: number, index: number) =>
  Math.round(p.poll.moodWeight * mood + p.poll.balanceWeight * index);
export function sample(day: number, s: City, m: Stats, index: number): Sample {
  return { day, people: m.people, mood: m.mood, index, cash: Math.round(s.cash), output: m.output };
}
export const trim = <T,>(list: T[] | undefined, add: T, keep: number) =>
  [...(list ?? []), add].slice(-keep);
// A yearly list of dated events with days left, for the calendar panel.
export function calendar(s: City) {
  const day = Math.floor(s.hour / time.day),
    year = r.days,
    inYear = day % year,
    at = (m: number, d = 1) => m * 30 + (d - 1),
    events = [
      { key: "landTax", at: at(r.april) },
      { key: "budget", at: at(9) },
      { key: "rates0", at: 0 },
      { key: "rates1", at: Math.floor(year / 4) },
      { key: "rates2", at: Math.floor(year / 2) },
      { key: "rates3", at: Math.floor((3 * year) / 4) },
      { key: "poll", at: Math.floor(year / 4) - 1 },
    ];
  const election = p.poll.electionYears * year - (day % (p.poll.electionYears * year));
  return [
    ...events.map((e) => ({ key: e.key, left: (e.at - inYear + year) % year || year })),
    { key: "election", left: election },
  ].sort((a, b) => a.left - b.left);
}
// Heatmap layers: one value (0 bad to 100 good) per home tile.
export function heat(s: City, info: Info, layer: string) {
  const land = landFn(s, info.supply.flood);
  return info.people.map((q) => {
    const i = p.layers.indexOf(layer);
    let v: number;
    if (layer === "mood") v = personal(q, 0).mood;
    else if (i >= 1 && i <= 8) v = q.parts[i - 1];
    else if (layer === "land") v = (100 * (land(q.x, q.z) - p.landScale[0])) / p.landScale[1];
    else if (layer === "rent") v = 100 - (100 * (q.rent / b.income[q.income])) / p.rentScale;
    else v = (q.income / 2) * 100;
    return { x: q.x, z: q.z, v: Math.max(0, Math.min(100, Math.round(v))) };
  });
}
export function districtReport(s: City, info: Info, name: (x: number, z: number) => number) {
  const out = new Map<number, { people: number; mood: number; homes: number }>();
  for (const q of info.people) {
    const d = name(q.x + 0.5, q.z + 0.5),
      o = out.get(d) ?? { people: 0, mood: 0, homes: 0 };
    o.people += q.size;
    o.mood += personal(q, 0).mood * q.size;
    o.homes++;
    out.set(d, o);
  }
  return [...out].map(([d, o]) => ({ district: d, people: o.people, homes: o.homes, mood: Math.round(o.mood / Math.max(1, o.people)) }));
}
export function validProgress(s: Partial<City>) {
  const good = (n: unknown, lo = 0, hi = 1e12) => typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;
  return (
    (s.tourists === undefined || good(s.tourists)) &&
    (s.popularity === undefined || good(s.popularity, 0, 100)) &&
    (s.history === undefined ||
      (Array.isArray(s.history) && s.history.length <= p.history.keep &&
        s.history.every((h) => h && good(h.day) && good(h.people) && good(h.mood, 0, 100) && good(h.index, 0, 100) && Number.isFinite(h.cash) && (h.output === undefined || good(h.output))))) &&
    (s.polls === undefined || (Array.isArray(s.polls) && s.polls.length <= p.poll.keep && s.polls.every((n) => good(n, 0, 100)))) &&
    (s.elections === undefined ||
      (Array.isArray(s.elections) && s.elections.length <= 50 && s.elections.every((e) => e && good(e.day) && typeof e.won === "boolean")))
  );
}
// Labour market: the workforce is a share of residents, jobs come from shops, malls and
// convenience stores. Unemployment is the share of the workforce without a job, in percent.
export function labour(people: number, shops: number) {
  const workforce = Math.round(people * p.labour.share),
    jobs = shops * r.shopJobs,
    employed = Math.min(workforce, jobs);
  return { workforce, jobs, employed, unemployment: workforce ? Math.round((1 - employed / workforce) * 1000) / 10 : 0 };
}
// Growth of the city's daily output against the sample about a year back, or the oldest one
// that has output when the record is shorter. Plain percent change over `days`, not compounded,
// so a young city does not show absurd yearly rates. Undefined until there is a sample.
export function growth(history: Sample[] | undefined, output: number, day: number) {
  const past = (history ?? []).filter((h) => h.output !== undefined && h.output > 0 && h.day < day).slice(-p.labour.growthSamples)[0];
  if (!past) return undefined;
  const rate = Math.round((output / past.output! - 1) * 1000) / 10;
  return { rate: Math.max(-p.labour.growthCap, Math.min(p.labour.growthCap, rate)), days: day - past.day };
}
