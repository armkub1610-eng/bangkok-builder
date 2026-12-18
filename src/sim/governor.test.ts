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

// Part 2: elections by difficulty, growth order, labour balance.
import { passMark, verdictOf, electionIn, lastYear, settle, retryFine, growthBlock, districtWork, strainOf, rawScores as raw2 } from "./governor";
import { progress as pg2, cityRules as r2 } from "../config/balance";
import { create as create2, step as step2, valid as valid2, stats as stats2, type City as City2 } from "./city";

test("the election pass mark follows the difficulty", () => {
  expect([0, 1, 2].map(passMark)).toEqual([50, 55, 60]);
  expect(verdictOf(0, 52, 9).won).toBe(true);
  expect(verdictOf(1, 52, 9).won).toBe(false);
  expect(verdictOf(1, 55, 9)).toEqual({ day: 9, won: true, approval: 55, need: 55 });
  expect(verdictOf(2, 59, 9).won).toBe(false);
  const term = pg2.poll.electionYears * r2.days;
  expect(electionIn(0)).toBe(term);
  expect(electionIn(term - 10)).toBe(10);
  expect(lastYear(term - r2.days)).toBe(true);
  expect(lastYear(term - r2.days - 1)).toBe(false);
});
test("election day leaves a verdict; the player then serves again, restarts for a fine, or moves to sandbox", () => {
  const term = pg2.poll.electionYears * r2.days,
    before = { ...create2(), hour: term * 24 - 1 },
    voted = step2(before, 2);
  expect(voted.elections?.length).toBe(1);
  expect(voted.verdict?.day).toBe(term);
  expect(voted.verdict?.need).toBe(55);
  expect(voted.verdict?.won).toBe(false); // an empty city has no approval
  expect(valid2(JSON.parse(JSON.stringify(voted)))).toBe(true);
  expect(valid2({ ...voted, verdict: { day: "x" } } as unknown as City2)).toBe(false);
  const lost = { ...voted, cash: 80_000_000 },
    retry = settle(lost, "retry");
  expect(retry.verdict).toBeUndefined();
  expect(retry.cash).toBe(80_000_000 - retryFine(80_000_000));
  expect(retryFine(0)).toBe(pg2.governor.election.fineMin);
  const free = settle(lost, "sandbox");
  expect(free.mode).toBe(r2.free);
  expect(free.cash).toBe(80_000_000);
  const won = settle({ ...lost, verdict: { day: term, won: true, approval: 70, need: 55 } }, "accept");
  expect(won.cash).toBe(80_000_000 + pg2.poll.prize);
  expect(won.verdict).toBeUndefined();
  expect(settle(retry, "retry")).toBe(retry);
  // Sandbox holds the vote for the record but never stops the player.
  expect(step2({ ...create2(0, r2.free), hour: term * 24 - 1 }, 2).verdict).toBeUndefined();
});
test("growth order: jobs, then health, safety and schools, once the city is past its first streets", () => {
  expect(growthBlock(1, { jobs: false })).toBe("jobs");
  expect(growthBlock(1, { jobs: true })).toBeUndefined();
  expect(growthBlock(2, { jobs: true, clinic: false, police: true, school: true })).toBe("clinic");
  expect(growthBlock(2, { jobs: true, clinic: true, police: false, school: true })).toBe("police");
  expect(growthBlock(2, { jobs: true, clinic: true, police: true, school: false })).toBe("school");
  expect(growthBlock(2, { jobs: true, clinic: true, police: true, school: true })).toBeUndefined();
  expect(growthBlock(2, {}, pg2.governor.growthFrom - 1)).toBeUndefined();
  // A street of townhouses on an avenue with shops nearby but no clinic, police or school.
  const street = (homes: number) => {
    const s = create2(1, 1, true, true);
    s.water = true;
    for (let i = 0; i < homes; i++) {
      const x = 60 + (i >> 1),
        z = i % 2 ? 1 : -1;
      s.cells[x + ",0"] = { x, z: 0, kind: "avenue", tier: 0, age: 0 };
      s.cells[x + "," + z] = { x, z, kind: "home", tier: 2, age: 1000 };
      if (i % 8 === 0) s.cells[x + "," + 2 * z] = { x, z: 2 * z, kind: "shop", tier: 1, age: 1000 };
    }
    return s;
  };
  const small = step2(street(10), 1),
    big = step2(street(40), 1);
  expect(stats2(street(40)).people).toBeGreaterThanOrEqual(pg2.governor.growthFrom);
  expect(Object.values(small.cells).some((c) => c.kind === "home" && c.tier === 3)).toBe(true);
  expect(Object.values(big.cells).filter((c) => c.kind === "home").every((c) => c.tier === 2)).toBe(true);
});
test("labour balance: industry without workers is short, cuts income and adds pollution; homes without jobs sit idle", () => {
  const cell = (x: number, kind: string, tier = 0) => ({ [x + ",0"]: { x, z: 0, kind, tier, age: 0 } }) as Record<string, never>;
  const homes = Object.assign({}, ...Array.from({ length: 10 }, (_, i) => cell(i, "home", 2))),
    idle = districtWork(homes)[0];
  expect(idle.workforce).toBe(Math.round(50 * pg2.labour.share));
  expect(idle.jobs).toBe(0);
  expect(idle.state).toBe("idle");
  expect(strainOf([idle])).toBe(0);
  const short = districtWork({ ...homes, ...cell(20, "factory") })[0];
  expect(short.jobs).toBe(pg2.governor.work.jobs.factory);
  expect(short.state).toBe("short");
  expect(short.excess).toBe(Math.round(120 - 31 * (1 + pg2.governor.work.slack)));
  const strain = strainOf([short]);
  expect(strain).toBeGreaterThan(0.5);
  // Shops alone never count as a shortage: only industry does.
  expect(districtWork({ ...homes, ...cell(20, "shop", 1), ...cell(21, "shop", 1), ...cell(22, "shop", 1), ...cell(23, "shop", 1) })[0].state).toBe("even");
  // Districts are counted apart.
  expect(districtWork({ ...homes, ...cell(100, "factory") }).length).toBe(2);
  const parts = [50, 50, 50, 60, 50, 60, 50, 50],
    clean = raw2(100, 10, 90000, parts),
    dirty = raw2(100, 10, 90000, parts, strain);
  expect(dirty.income).toBeLessThan(clean.income);
  expect(dirty.clean).toBeLessThan(clean.clean);
  expect(dirty.health).toBeLessThan(clean.health);
  expect(dirty.safety).toBe(clean.safety);
});
