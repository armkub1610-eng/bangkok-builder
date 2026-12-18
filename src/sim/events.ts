import { events as e, cityRules as r, time } from "../config/balance";
import type { City } from "./city";
import { date, key } from "./city";
import { state } from "./services";
import type { report as reportFn } from "./services";

export type Active = { kind: string; until: number; prepared: boolean };
export type Logged = { day: number; kind: string; prepared: boolean };
// A deterministic hash so the same save always meets the same events.
function hash(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const month = (day: number) => date(day * time.day).getUTCMonth();
export const kindsFor = (day: number, big: boolean) =>
  Object.entries(e.kinds)
    .filter(([, v]) => !v.good && v.big === big && v.months.includes(month(day)))
    .map(([k]) => k);
// Roll today's event, if any: small ones every ~2 weeks, big ones 1 to 2 times a year.
export function roll(day: number, seed = 0): string | undefined {
  const bigChance = e.bigPerYear / r.days,
    smallChance = 1 / e.smallEvery,
    u = hash(day, seed);
  const pickFrom = (list: string[], v: number) => (list.length ? list[Math.floor(v * list.length) % list.length] : undefined);
  if (u < bigChance) return pickFrom(kindsFor(day, true), hash(day, seed + 7));
  if (u < bigChance + smallChance) return pickFrom(kindsFor(day, false), hash(day, seed + 13));
  return undefined;
}
export const goodKinds = () => Object.entries(e.kinds).filter(([, v]) => v.good).map(([k]) => k);
// Today's event for a difficulty: a small event turns into good news with the odds of that mode.
export function rollFor(day: number, seed = 0, mode = 1): string | undefined {
  const kind = roll(day, seed);
  if (!kind || e.kinds[kind].big) return kind;
  const good = goodKinds();
  return hash(day, seed + 21) < (e.goodOdds[mode] ?? e.goodOdds[1]) && good.length ? good[Math.floor(hash(day, seed + 29) * good.length) % good.length] : kind;
}
export const prepCost = (kind: string) => e.kinds[kind]?.prep ?? 0;
export const isPrepared = (s: City, kind: string) => (s.prep ?? []).includes(kind);
export const active = (s: City) => (s.events ?? []).filter((a) => a.until > s.hour);
export const shock = (s: City) => active(s).find((a) => a.kind === "slowdown");
export const hazePenalty = (s: City) => {
  const a = active(s).find((x) => x.kind === "haze");
  return a ? e.kinds.haze.penalty! * (a.prepared ? e.prepCut : 1) : 0;
};
export function validEvents(s: Partial<City>) {
  const ok = (n: unknown) => typeof n === "number" && Number.isFinite(n) && n >= 0;
  return (
    (s.events === undefined || (Array.isArray(s.events) && s.events.length <= e.keep && s.events.every((a) => a && Object.hasOwn(e.kinds, a.kind) && ok(a.until) && typeof a.prepared === "boolean"))) &&
    (s.eventLog === undefined || (Array.isArray(s.eventLog) && s.eventLog.length <= e.keep && s.eventLog.every((a) => a && Object.hasOwn(e.kinds, a.kind) && ok(a.day)))) &&
    (s.prep === undefined || (Array.isArray(s.prep) && s.prep.every((k) => Object.hasOwn(e.kinds, k)))) &&
    (s.alertDay === undefined || ok(s.alertDay))
  );
}

// Apply one event to the city. Preparing for it in advance cuts the damage in half or avoids it.
export function apply(s: City, kind: string, day: number, info: ReturnType<typeof reportFn>): City {
  const spec = e.kinds[kind],
    prepared = isPrepared(s, kind),
    next: City = { ...s, cells: { ...s.cells } },
    list = [...(s.events ?? []).filter((a) => a.until > s.hour)];
  next.eventLog = [...(s.eventLog ?? []), { day, kind, prepared }].slice(-e.keep);
  if (spec.hours > 1) list.push({ kind, until: s.hour + spec.hours, prepared });
  next.events = list.slice(-e.keep);
  const u = state(next);
  if (kind === "flood") next.civic = { ...u, storm: true };
  if (kind === "heat" && !prepared) next.civic = { ...u, powerOff: true };
  if (spec.good) next.cash += spec.gain ?? 0;
  if (kind === "sinkhole" || kind === "pipe") next.cash -= Math.round((spec.cost ?? 0) * (prepared ? e.prepCut : 1));
  if (kind === "fire") {
    const homes = Object.values(s.cells).filter((c) => (c.kind === "shop" || c.kind === "home" || c.kind === "market") && (c.tier > 0 || c.kind === "market")),
      pick = homes.length ? homes[Math.floor(hash(day, 99) * homes.length) % homes.length] : undefined,
      saved = prepared || (info.coverage.fire || 0) >= r.percent / 2;
    if (pick && !saved) next.cells[key(pick.x, pick.z)] = { ...pick, tier: 0, age: 0 };
  }
  next.prep = (s.prep ?? []).filter((p) => p !== kind);
  if (spec.emergency) next.alertDay = day;
  return next;
}
// Close effects whose event has ended (storm stops, power returns).
export function expire(s: City): City {
  const ended = (s.events ?? []).filter((a) => a.until <= s.hour),
    still = (s.events ?? []).filter((a) => a.until > s.hour);
  if (!ended.length) return s;
  const u = state(s),
    out: City = { ...s, events: still };
  if (ended.some((a) => a.kind === "flood") && !still.some((a) => a.kind === "flood")) out.civic = { ...u, storm: false };
  if (ended.some((a) => a.kind === "heat") && !still.some((a) => a.kind === "heat")) out.civic = { ...(out.civic ?? u), powerOff: false };
  return out;
}
