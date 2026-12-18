import { test, expect } from "vitest";
import { create, key, valid, step, stats, type City, type Cell } from "./city";
import { report } from "./services";
import { rawScores, approvalOf, bonusOf, penalised, scorecard, dayOfGovernor, grant, closeYear, weakest, validGovernor, kpis, type Scores } from "./governor";
import { progress as p, cityRules as r, time } from "../config/balance";

const g = p.governor;
const all = (n: number): Scores => ({ income: n, jobs: n, safety: n, health: n, education: n, clean: n });
const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({ ...s, cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) } });

test("the six weights add up to one and give the approval", () => {
  expect(kpis.reduce((sum, k) => sum + g.weights[k], 0)).toBeCloseTo(1);
  expect(approvalOf(all(100))).toBe(100);
  expect(approvalOf(all(0))).toBe(0);
  // Only income at 100: approval is the income weight.
  expect(approvalOf({ ...all(0), income: 100 })).toBe(Math.round(100 * g.weights.income));
  expect(approvalOf({ ...all(0), clean: 100 })).toBe(Math.round(100 * g.weights.clean));
  // The bonus is added on top and the total never passes 100.
  expect(approvalOf(all(50), 3)).toBe(53);
  expect(approvalOf(all(100), 5)).toBe(100);
});

test("results come from income per head, jobs and the happiness parts", () => {
  const parts = [0, 0, 0, 40, 70, 60, 50, 0];
  const none = rawScores(0, 0, 0, parts);
  expect(none.income).toBe(0);
  expect(none.jobs).toBe(0);
  const s = rawScores(1000, 0, 1000 * g.incomeTarget, parts);
  expect(s.income).toBe(100);
  expect(s.jobs).toBe(0); // no workplaces at all
  expect([s.safety, s.health, s.education, s.clean]).toEqual([70, 60, 50, 40]);
  // Enough shops for the whole workforce: full employment.
  const shops = Math.ceil((1000 * p.labour.share) / r.shopJobs);
  expect(rawScores(1000, shops, 0, parts).jobs).toBe(100);
  expect(rawScores(1000, 0, 500 * g.incomeTarget, parts).income).toBe(50);
});

test("temples and parks add a small capped bonus", () => {
  const s = create(0, 1, false);
  expect(bonusOf(s.cells)).toBe(0);
  const one = put(s, cell(cx + 3, cz + 3, "park"));
  expect(bonusOf(one.cells)).toBe(g.bonusEach);
  const many = put(s, ...Array.from({ length: 40 }, (_, i) => cell(cx + 3 + i, cz + 9, "park")));
  expect(bonusOf(many.cells)).toBe(g.bonusCap);
});

test("a result low for the set days brings a letter, then slides until it is fixed", () => {
  const bad = { ...all(80), health: g.low - 1 };
  let gov = undefined as ReturnType<typeof dayOfGovernor>["gov"] | undefined;
  for (let d = 1; d < g.letterDays; d++) {
    const out = dayOfGovernor(gov, bad, d);
    expect(out.fresh).toEqual([]);
    gov = out.gov;
  }
  const sent = dayOfGovernor(gov, bad, g.letterDays);
  expect(sent.fresh).toEqual([{ kpi: "health", day: g.letterDays }]);
  expect(sent.gov.letters).toHaveLength(1);
  // Ignored: the shown result drops by the daily penalty, and no second letter is sent.
  const later = dayOfGovernor(sent.gov, bad, g.letterDays + 1);
  expect(later.fresh).toEqual([]);
  expect(later.gov.decay!.health).toBe(g.decay);
  expect(penalised(bad, later.gov).health).toBe(g.low - 1 - g.decay);
  let run = later.gov;
  for (let d = 0; d < 200; d++) run = dayOfGovernor(run, bad, g.letterDays + 2 + d).gov;
  expect(penalised(bad, run).health).toBe(0);
  // Fixed: the letter closes and the penalty is gone.
  const fixed = dayOfGovernor(run, all(80), 500);
  expect(fixed.closed).toEqual(["health"]);
  expect(fixed.gov.letters).toEqual([]);
  expect(penalised(all(80), fixed.gov).health).toBe(80);
});

test("a dip shorter than the set days sends nothing", () => {
  const bad = { ...all(80), clean: 0 };
  let gov = dayOfGovernor(undefined, bad, 1).gov;
  gov = dayOfGovernor(gov, all(80), 2).gov;
  for (let d = 3; d < 3 + g.letterDays - 1; d++) {
    const out = dayOfGovernor(gov, bad, d);
    expect(out.fresh).toEqual([]);
    gov = out.gov;
  }
});

test("the annual grant follows population and the scorecard", () => {
  const base = 10000 * g.grant.perHead;
  expect(grant(10000, 50, 20, 2)).toEqual({ base, pct: 0, total: base });
  expect(grant(10000, 50, g.grant.jobless - 1, 2).pct).toBe(g.grant.step);
  expect(grant(10000, g.grant.approval, g.grant.jobless - 1, 0).pct).toBe(g.grant.max);
  expect(grant(10000, g.grant.cutBelow - 1, 0, 0).pct).toBe(-g.grant.cut);
  expect(grant(10000, g.grant.cutBelow - 1, 0, 0).total).toBe(Math.round(base * (1 - g.grant.cut / 100)));
  expect(grant(0, 100, 0, 0).total).toBe(0);
});

test("the yearly record keeps this year and the one before", () => {
  const a = closeYear(undefined, 365, all(40), 40, { total: 100, pct: 0 });
  expect(a.prev).toBeUndefined();
  const b = closeYear(a, 730, all(60), 60, { total: 200, pct: 5 });
  expect(b.prev!.approval).toBe(40);
  expect(b.year!.grant).toBe(200);
  expect(weakest({ ...all(50), clean: 10, jobs: 20, health: 30 })).toEqual(["clean", "jobs", "health"]);
});

test("the grant is paid each January and the record is saved and reloads", () => {
  const cs: Cell[] = [];
  for (let j = 1; j <= 5; j++) cs.push(cell(cx, cz - j, "soi"), cell(cx - 1, cz - j, "home", 2), cell(cx + 1, cz - j, "home", 1));
  const s = put({ ...create(0, 1, false), water: true, hour: (r.days - 1) * time.day + 23 }, ...cs),
    before = scorecard(s, report(s), stats(s));
  expect(before.approval).toBeGreaterThanOrEqual(0);
  const next = step(s, 2);
  expect(next.governor?.year?.day).toBe(r.days);
  expect(next.governor!.year!.grant).toBeGreaterThan(0);
  expect((next.news ?? []).some((n) => n.text.includes("งบประจำปี"))).toBe(true);
  expect(valid(JSON.parse(JSON.stringify(next)))).toBe(true);
  // Sandbox gets the record but no money.
  const free = step({ ...s, mode: r.free }, 2);
  expect(free.governor?.year).toBeDefined();
  expect(free.cash).toBeLessThanOrEqual(s.cash);
});

test("old saves without a scorecard load, broken ones are refused", () => {
  const s = create(0, 1, false);
  expect(valid(s)).toBe(true);
  expect(validGovernor({})).toBe(true);
  expect(validGovernor({ governor: { letters: [{ kpi: "health", day: 3 }], decay: { health: 4 } } })).toBe(true);
  expect(validGovernor({ governor: { letters: [{ kpi: "magic", day: 3 }] } })).toBe(false);
  expect(validGovernor({ governor: { decay: { health: 400 } } })).toBe(false);
  expect(validGovernor({ governor: { year: { day: 1, scores: { income: 1 }, approval: 5, grant: 1, pct: 0 } } })).toBe(false);
  expect(validGovernor({ governor: [] })).toBe(false);
});
