import { progress as p, cityRules as r, services as sv, world as w } from "../config/balance";
import { district } from "./land";
import { hazeSeason } from "./products";
import type { City, Cell } from "./city";
import { labour } from "./progress";

// Governor scorecard: six results the city is judged on, each 0 to 100, and one weighted total
// (approval). It reads the same data as happiness, so the two never disagree. A result that
// stays low brings a formal complaint letter, and while the letter is open the result keeps
// sliding toward zero. Every January the central government pays a grant sized by population
// and by how the scorecard looks.
const g = p.governor;
export const kpis = ["income", "jobs", "safety", "health", "education", "clean"] as const;
export type Kpi = (typeof kpis)[number];
export type Scores = Record<Kpi, number>;
export type Letter = { kpi: Kpi; day: number };
export type Year = {
  sales?: number; day: number; scores: Scores; approval: number; grant: number; pct: number };
export type Governor = {
  low?: Partial<Scores>;
  decay?: Partial<Scores>;
  letters?: Letter[];
  week?: Scores;
  year?: Year;
  prev?: Year;
};
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

// Results before any complaint-letter penalty. `parts` are the city-wide happiness parts
// (housing, work, commute, environment, safety, health, education, leisure).
// `strain` (0 to 1) is the share of jobs that industry cannot fill: it cuts income and adds pollution.
export function rawScores(people: number, shops: number, output: number, parts: number[], strain = 0, haze = 0): Scores {
  const dirt = strain * g.work.pollution;
  return {
    income: people ? clamp(((100 * output) / people / g.incomeTarget) * (1 - strain * g.work.outputLoss)) : 0,
    jobs: people ? clamp(100 - labour(people, shops).unemployment) : 0,
    safety: clamp(parts[4] ?? 0),
    health: clamp((parts[5] ?? 0) - dirt),
    education: clamp(parts[6] ?? 0),
    clean: clamp((parts[3] ?? 0) - dirt - haze),
  };
}
// Workers and jobs in each district. Jobs are shops plus industry; a district is "short" when
// industry asks for more workers than live there (with some slack), and "idle" when workers
// outnumber jobs.
export type Work = { district: number; workforce: number; jobs: number; industry: number; excess: number; state: "short" | "idle" | "even" };
export function districtWork(cells: Record<string, Cell>): Work[] {
  const rows = new Map<number, { people: number; jobs: number; industry: number }>();
  for (const c of Object.values(cells)) {
    const people = c.kind === "home" ? r.capacity[c.tier] : c.kind === "flat" && c.tier ? sv.flatSize / 4 : 0,
      shop = (c.kind === "shop" && c.tier) || (c.kind === "home" && c.tier === 3) ? r.shopJobs : (r.retail[c.kind] ?? 0) * r.shopJobs,
      industry = g.work.jobs[c.kind] ?? 0;
    if (!people && !shop && !industry) continue;
    const d = district(c.x + 0.5, c.z + 0.5),
      row = rows.get(d) ?? { people: 0, jobs: 0, industry: 0 };
    row.people += people;
    row.jobs += shop + industry;
    row.industry += industry;
    rows.set(d, row);
  }
  return [...rows.entries()].sort((a, b) => a[0] - b[0]).map(([d, row]) => {
    const workforce = Math.round(row.people * p.labour.share),
      excess = Math.min(row.industry, Math.max(0, Math.round(row.jobs - workforce * (1 + g.work.slack))));
    return { district: d, workforce, jobs: row.jobs, industry: row.industry, excess, state: excess > 0 ? "short" : row.jobs < workforce ? "idle" : "even" };
  });
}
export function strainOf(work: Work[]) {
  const jobs = work.reduce((n, x) => n + x.jobs, 0);
  return jobs ? Math.min(1, work.reduce((n, x) => n + x.excess, 0) / jobs) : 0;
}
// Growth order: the first thing a home still lacks before it can reach the next tier.
export function growthBlock(tier: number, has: Record<string, boolean>, people = Infinity) {
  if (people < g.growthFrom) return undefined;
  return (g.growth[tier + 1] ?? []).find((need) => !has[need]);
}
// Elections: approval needed by difficulty, days left, the result, and what the player chooses after.
export type Verdict = { day: number; won: boolean; approval: number; need: number };
export const passMark = (mode: number) => g.election.pass[mode] ?? g.election.pass[1];
const term = p.poll.electionYears * r.days;
export const electionIn = (day: number) => term - (day % term);
export const lastYear = (day: number) => electionIn(day) <= r.days;
export const verdictOf = (mode: number, approval: number, day: number): Verdict => ({ day, won: approval >= passMark(mode), approval, need: passMark(mode) });
export const retryFine = (cash: number) => Math.max(g.election.fineMin, Math.round(Math.max(0, cash) * g.election.fineShare));
// accept: take the prize and serve again. retry: pay the fine and start the term again.
// sandbox: keep the city and play on without money limits or elections.
export function settle(s: City, choice: "accept" | "retry" | "sandbox"): City {
  const v = s.verdict;
  if (!v) return s;
  const done = { ...s, verdict: undefined };
  if (v.won) return { ...done, cash: s.cash + p.poll.prize };
  if (choice === "sandbox") return { ...done, mode: r.free };
  return { ...done, cash: s.cash - retryFine(s.cash) };
}
// Temples and parks add a little approval on top of the six results.
export const bonusOf = (cells: Record<string, Cell>) =>
  Math.min(g.bonusCap, Object.values(cells).filter((c) => g.bonusKinds.includes(c.kind)).length * g.bonusEach);
export const approvalOf = (scores: Scores, bonus = 0) =>
  clamp(kpis.reduce((sum, k) => sum + scores[k] * g.weights[k], 0) + bonus);
export const penalised = (raw: Scores, gov?: Governor): Scores =>
  Object.fromEntries(kpis.map((k) => [k, clamp(raw[k] - (gov?.decay?.[k] ?? 0))])) as Scores;

type Totals = { people: number; shops: number; output: number };
export function scorecard(s: City, info: { parts: number[] }, m: Totals) {
  const work = districtWork(s.cells),
    raw = rawScores(m.people, m.shops, m.output, info.parts, strainOf(work), hazeSeason(s.hour)),
    scores = penalised(raw, s.governor),
    bonus = bonusOf(s.cells),
    week = s.governor?.week;
  return {
    raw,
    scores,
    work,
    bonus,
    approval: approvalOf(scores, bonus),
    // +1 rising, -1 falling, 0 steady, against the snapshot taken up to a week ago.
    trend: Object.fromEntries(kpis.map((k) => [k, week ? Math.sign(scores[k] - week[k]) : 0])) as Scores,
    letters: s.governor?.letters ?? [],
  };
}
// One day of the scorecard: count the days each result has been low, send a letter after the
// set number of days, grow the penalty while a letter is open, and close it once the result
// (before the penalty) is back above the line.
export function dayOfGovernor(gov: Governor | undefined, raw: Scores, day: number) {
  const low: Partial<Scores> = {},
    decay: Partial<Scores> = {},
    fresh: Letter[] = [],
    closed: Kpi[] = [];
  let letters = [...(gov?.letters ?? [])];
  for (const k of kpis) {
    const open = letters.some((l) => l.kpi === k);
    if (raw[k] >= g.low) {
      if (open) {
        letters = letters.filter((l) => l.kpi !== k);
        closed.push(k);
      }
      continue;
    }
    const days = (gov?.low?.[k] ?? 0) + 1;
    low[k] = days;
    if (open) decay[k] = Math.min(100, (gov?.decay?.[k] ?? 0) + g.decay);
    else if (days >= g.letterDays) {
      const letter = { kpi: k, day };
      letters.push(letter);
      fresh.push(letter);
    }
  }
  const next: Governor = { ...gov, low, decay, letters };
  if (!gov?.week || day % g.trendDays === 0) next.week = penalised(raw, next);
  return { gov: next, fresh, closed };
}
// Annual grant: a base by population, plus a step for each target met, minus a cut when
// approval is poor.
export function grant(people: number, approval: number, unemployment: number, openLetters: number) {
  const base = Math.round(people * g.grant.perHead),
    met = [unemployment < g.grant.jobless, approval >= g.grant.approval, openLetters === 0].filter(Boolean).length,
    pct = approval < g.grant.cutBelow ? -g.grant.cut : Math.min(g.grant.max, met * g.grant.step);
  return { base, pct, total: Math.round(base * (1 + pct / 100)) };
}
// The January record kept for the yearly summary; the one before it moves to `prev`.
export function closeYear(gov: Governor | undefined, day: number, scores: Scores, approval: number, pay: { total: number; pct: number }): Governor {
  return { ...gov, prev: gov?.year, year: { day, scores, approval, grant: pay.total, pct: pay.pct } };
}
// The three weakest results, worst first: what to fix next.
export const weakest = (scores: Scores, count = 3) => [...kpis].sort((a, b) => scores[a] - scores[b]).slice(0, count);

export function validGovernor(s: { governor?: unknown }) {
  const gov = s.governor as Governor | undefined;
  const v = (s as { verdict?: Verdict }).verdict;
  if (v !== undefined && !(v && typeof v === "object" && Number.isFinite(v.day) && typeof v.won === "boolean" && Number.isFinite(v.approval) && Number.isFinite(v.need))) return false;
  if (gov === undefined) return true;
  if (!gov || typeof gov !== "object" || Array.isArray(gov)) return false;
  const num = (n: unknown, hi = 100) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= hi,
    part = (o: unknown, hi = 100) =>
      o === undefined || (!!o && typeof o === "object" && !Array.isArray(o) && Object.entries(o).every(([k, v]) => (kpis as readonly string[]).includes(k) && num(v, hi))),
    full = (o: unknown) => part(o) && !!o && kpis.every((k) => k in (o as object)),
    year = (y: unknown) =>
      y === undefined ||
      (!!y && typeof y === "object" && num((y as Year).day, 1e9) && full((y as Year).scores) && num((y as Year).approval) && num((y as Year).grant, 1e13) &&
        typeof (y as Year).pct === "number" && Math.abs((y as Year).pct) <= 100);
  return (
    part(gov.low, 1e9) &&
    part(gov.decay) &&
    (gov.week === undefined || full(gov.week)) &&
    (gov.letters === undefined ||
      (Array.isArray(gov.letters) && gov.letters.length <= kpis.length && gov.letters.every((l) => l && (kpis as readonly string[]).includes(l.kpi) && num(l.day, 1e9)))) &&
    year(gov.year) &&
    year(gov.prev)
  );
}
