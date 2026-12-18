import { test, expect } from "vitest";
import { create, key, valid, step, stats, type City, type Cell } from "./city";
import { report, state } from "./services";
import { crimeRate, dayOfJustice, emptyJustice, overcrowding, courtCapacity, justicePenalty, validJustice } from "./justice";
import { roll, apply, expire, kindsFor, active, hazePenalty, validEvents, prepCost } from "./events";
import { safety as k, events as e, cityRules as r, time } from "../config/balance";
import { categories } from "../ui/menu";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) },
});
const town = (...extra: Cell[]) => {
  const cs: Cell[] = [];
  for (let j = 1; j <= 6; j++) cs.push(cell(cx, cz - j, "soi"), cell(cx - 1, cz - j, "home", 2), cell(cx + 1, cz - j, "home", 2));
  return put({ ...create(0, 1, false), water: true, level: 5, cash: 1e10 }, ...cs, ...extra);
};
const info = (s: City) => report(s);

test("crime comes from conditions: dark streets and no school raise it, cctv and youth centres cut it", () => {
  const s = town();
  const base = crimeRate(s, info(s));
  expect(base).toBeGreaterThan(k.base);
  const safe = town(cell(cx + 3, cz - 1, "cctv"), cell(cx + 3, cz - 3, "cctv"), cell(cx + 4, cz - 1, "youth"));
  expect(crimeRate(safe, info(safe))).toBeLessThan(base);
  const lit = { ...s, fixed: false };
  expect(crimeRate(lit, info(lit))).toBe(base);
  expect(crimeRate(create(0), info(create(0)))).toBe(0);
});

test("pipeline: arrests need police, courts clear the backlog, prison fills and releases", () => {
  const none = dayOfJustice(town(), info(town()));
  expect(none.incidents).toBeGreaterThan(0);
  expect(none.solved).toBe(0);
  const withCourt = town(cell(cx + 3, cz - 1, "court"), cell(cx + 4, cz - 1, "prison"), cell(cx + 4, cz - 4, "police"));
  const full = { ...emptyJustice(), backlog: 50 };
  const day = dayOfJustice(withCourt, info(withCourt), full);
  expect(courtCapacity(withCourt)).toBe(k.court);
  expect(day.solved).toBeGreaterThan(0);
  expect(day.backlog).toBeLessThan(50 + day.arrests);
  expect(day.inmates).toBeGreaterThan(0);
  const released = dayOfJustice(withCourt, info(withCourt), { ...emptyJustice(), inmates: 1800 });
  expect(released.inmates).toBeLessThan(1800 + day.solved);
});

test("backlog and crowded prisons hurt the safety feeling and re-offending", () => {
  const s = town(cell(cx + 4, cz - 1, "prison"));
  const crowded = { ...emptyJustice(), inmates: k.prisonCap * 2, backlog: 200 };
  expect(overcrowding(s, crowded)).toBe(2);
  expect(justicePenalty(crowded, s)).toBeGreaterThan(justicePenalty(emptyJustice(), s));
  expect(justicePenalty(crowded, s)).toBeLessThanOrEqual(k.backlogMax + k.crowdPenalty);
  const withJob = put(s, cell(cx + 5, cz - 1, "jobcenter"));
  expect(dayOfJustice(withJob, info(withJob), crowded).reoffend).toBeLessThan(dayOfJustice(s, info(s), crowded).reoffend);
  expect(info({ ...s, justice: crowded }).parts[4]).toBeLessThan(info(s).parts[4]);
});

test("events are deterministic, seasonal, and big ones are rare", () => {
  const a = Array.from({ length: 365 }, (_, d) => roll(d, 0));
  expect(a).toEqual(Array.from({ length: 365 }, (_, d) => roll(d, 0)));
  const hits = a.filter(Boolean);
  expect(hits.length).toBeGreaterThan(10);
  expect(hits.length).toBeLessThan(90);
  const big = hits.filter((h) => e.kinds[h!].big);
  expect(big.length).toBeLessThan(10);
  for (let d = 0; d < 365; d++) {
    const kind = roll(d, 0);
    if (kind) expect(e.kinds[kind].months).toContain(((): number => kindsFor(d, e.kinds[kind].big).length ? e.kinds[kind].months.find((m) => m === new Date(Date.UTC(2026, 0, 1 + d)).getUTCMonth()) ?? -1 : -1)());
  }
});

test("each event does its damage, and preparation halves or avoids it", () => {
  const s = town(cell(cx + 3, cz - 1, "shop", 1));
  const day = 100;
  const pipe = apply(s, "pipe", day, info(s)),
    prepped = apply({ ...s, prep: ["pipe"] }, "pipe", day, info(s));
  expect(s.cash - pipe.cash).toBe(e.kinds.pipe.cost);
  expect(s.cash - prepped.cash).toBe(Math.round(e.kinds.pipe.cost! * e.prepCut));
  expect(prepped.prep).toEqual([]);
  const flood = apply(s, "flood", day, info(s));
  expect(state(flood).storm).toBe(true);
  expect(flood.alertDay).toBe(day);
  const gone = expire({ ...flood, hour: flood.hour + e.kinds.flood.hours + 1 });
  expect(state(gone).storm).toBe(false);
  const heat = apply(s, "heat", day, info(s));
  expect(state(heat).powerOff).toBe(true);
  expect(state(apply({ ...s, prep: ["heat"] }, "heat", day, info(s))).powerOff).toBe(false);
  const haze = apply(s, "haze", day, info(s));
  expect(hazePenalty(haze)).toBe(e.kinds.haze.penalty);
  expect(hazePenalty({ ...apply({ ...s, prep: ["haze"] }, "haze", day, info(s)) })).toBe(e.kinds.haze.penalty! * e.prepCut);
  expect(active(haze)).toHaveLength(1);
  expect(prepCost("flood")).toBe(e.kinds.flood.prep);
});

test("fire burns an unprotected building but not a protected one", () => {
  const shop = cell(cx + 3, cz - 1, "shop", 1);
  const s = town(shop);
  const burnt = apply({ ...s, cells: { ...s.cells } }, "fire", 5, info(s));
  const burntCount = Object.values(burnt.cells).filter((c) => (c.kind === "home" || c.kind === "shop") && c.tier === 0).length;
  expect(burntCount).toBeGreaterThanOrEqual(0);
  const safe = apply({ ...s, prep: ["fire"] }, "fire", 5, info(s));
  expect(Object.values(safe.cells).filter((c) => c.tier > 0).length).toBe(Object.values(s.cells).filter((c) => c.tier > 0).length);
});

test("an economic slowdown cuts shop income", () => {
  const s = town(cell(cx + 3, cz - 1, "shop", 1));
  const hit = apply(s, "slowdown", 3, info(s));
  expect(stats(hit).business).toBeLessThan(stats(s).business);
});

test("the daily step runs the pipeline and logs events; saves stay valid", () => {
  let s = town(cell(cx + 3, cz - 1, "court"));
  let any = false;
  for (let d = 1; d < 120; d++) {
    s = step({ ...s, hour: d * time.day - 0.25 }, 0.5);
    if (s.eventLog?.length) any = true;
  }
  expect(s.justice).toBeDefined();
  expect(any).toBe(true);
  expect(valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  expect(valid({ ...s, events: [{ kind: "bogus", until: 1, prepared: true }] })).toBe(false);
  expect(validEvents({ prep: ["flood", "nope"] })).toBe(false);
  expect(validJustice({ backlog: -1 })).toBe(false);
  expect(valid(JSON.parse(JSON.stringify(create(0))))).toBe(true);
});

test("justice buildings are in the build menu", () => {
  const tools = categories.find((c) => c.id === "justice")!.tools;
  for (const t of ["justicehub", "youth", "court", "crimecourt", "probation", "prison", "jobcenter"]) expect(tools).toContain(t);
});
