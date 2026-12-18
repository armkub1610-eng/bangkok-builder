import { test, expect } from "vitest";
import { create, key, valid, step, stats, type City, type Cell } from "./city";
import { report } from "./services";
import { levelGoal, promote, popularity, calendar, heat, districtReport, trim, sample, validProgress } from "./progress";
import { progress as p, cityRules as r, time } from "../config/balance";
import { district } from "./land";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) },
});
const town = () => {
  const cs: Cell[] = [];
  for (let j = 1; j <= 5; j++) cs.push(cell(cx, cz - j, "soi"), cell(cx - 1, cz - j, "home", 2), cell(cx + 1, cz - j, "home", 1));
  return put({ ...create(0, 1, false), water: true, level: 3 }, ...cs);
};
const info = (s: City) => report(s);

test("levels 4 to 7 need population and their quality condition", () => {
  const s = town(),
    m = stats(s, info(s));
  expect(levelGoal(s, info(s), m)!.ready).toBe(false);
  const rich = { ...m, people: p.next[4].people };
  const g = levelGoal(s, info(s), rich)!;
  expect(g.level).toBe(4);
  expect(g.ready).toBe(g.pillars >= p.next[4].pillars);
  // Level 5 needs tourists, so with none it can never be ready.
  const five = { ...s, level: 4 };
  const g5 = levelGoal(five, info(five), { ...m, people: 1e9 })!;
  expect(g5.ready).toBe(false);
  expect(levelGoal({ ...five, tourists: p.next[5].tourists }, info(five), { ...m, people: 1e9 })!.ready).toBe(true);
  expect(levelGoal({ ...s, level: 7 }, info(s), m)).toBeUndefined();
});

test("promotion pays the reward once and never skips a level", () => {
  const s = { ...town(), level: 4, tourists: 2e6, cash: 0 },
    m = { ...stats(s, info(s)), people: 5e5 };
  const up = promote(s, info(s), m);
  expect(up.level).toBe(5);
  expect(up.cash).toBe(p.next[5].reward);
  const s5 = { ...s, level: 4, tourists: 1e6 };
  const out = promote(s5, info(s5), { ...m, people: 3e5 });
  expect(out.level).toBe(5);
  expect(out.cash).toBe(p.next[5].reward);
  expect(promote({ ...s5, level: 2 }, info(s5), m).level).toBe(2);
});

test("popularity blends mood and balance index; elections and polls happen on schedule", () => {
  expect(popularity(100, 100)).toBe(100);
  expect(popularity(50, 50)).toBe(50);
  const s = town();
  const q = Math.floor(r.days / 4);
  const polled = step({ ...s, hour: q * time.day - 0.25 }, 0.5);
  expect(polled.polls?.length).toBe(1);
  expect(polled.popularity).toBeGreaterThanOrEqual(0);
  const e = p.poll.electionYears * r.days;
  const voted = step({ ...s, hour: e * time.day - 0.25 }, 0.5);
  expect(voted.elections?.length).toBe(1);
  expect(voted.news?.some((n) => n.text.includes("เลือกตั้ง"))).toBe(true);
});

test("history keeps the newest samples within the cap", () => {
  const s = town(), m = stats(s, info(s));
  let list = undefined as ReturnType<typeof sample>[] | undefined;
  for (let i = 0; i < p.history.keep + 20; i++) list = trim(list, sample(i * 7, s, m, 50), p.history.keep);
  expect(list).toHaveLength(p.history.keep);
  expect(list![list!.length - 1].day).toBe((p.history.keep + 19) * 7);
  const weekly = step({ ...s, hour: 7 * time.day - 0.25 }, 0.5);
  expect(weekly.history?.length).toBe(1);
});

test("12 heatmap layers each give 0 to 100 per home", () => {
  expect(p.layers).toHaveLength(12);
  const s = town();
  for (const l of p.layers) {
    const pts = heat(s, info(s), l);
    expect(pts.length).toBeGreaterThan(0);
    for (const q of pts) {
      expect(q.v).toBeGreaterThanOrEqual(0);
      expect(q.v).toBeLessThanOrEqual(100);
    }
  }
  expect(districtReport(s, info(s), district).reduce((n, d) => n + d.people, 0)).toBe(stats(s, info(s)).people);
});

test("calendar lists dated events in order with days left", () => {
  const list = calendar(town());
  expect(list.length).toBeGreaterThan(5);
  for (let i = 1; i < list.length; i++) expect(list[i - 1].left).toBeLessThanOrEqual(list[i].left);
  for (const e of list) expect(e.left).toBeGreaterThan(0);
  expect(list.some((e) => e.key === "election")).toBe(true);
});

test("old saves load and bad progress fields are rejected", () => {
  const s = create(0);
  expect(valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  expect(valid({ ...s, level: 6 })).toBe(true);
  expect(valid({ ...s, level: 9 })).toBe(false);
  expect(valid({ ...s, tourists: 5, popularity: 60, polls: [50, 60] })).toBe(true);
  expect(validProgress({ popularity: 300 })).toBe(false);
  expect(validProgress({ polls: Array(99).fill(1) })).toBe(false);
  expect(validProgress({ history: [{ day: 1, people: 2, mood: 500, index: 3, cash: 1 }] })).toBe(false);
});
