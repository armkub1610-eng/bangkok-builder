import { linked } from "./rail";
import {
  services as b,
  cityRules as r,
  finance as f,
  tourism,
  time,
  weights,
} from "../config/balance";
import type { City, Cell, Point } from "./city";
import { happiness, timeOfDay } from "./model";
import { justicePenalty } from "./justice";
import { hazePenalty } from "./events";
export const civicState = () => ({
  waterOff: false,
  powerOff: false,
  storm: false,
  fill: 0,
  waste: 0,
  pipes: 0,
  closed: 0,
  hours: 0,
  good: 0,
  score: undefined as number | undefined,
  opened: {} as Record<string, number>,
  relief: {} as Record<string, number>,
});
export type Civic = ReturnType<typeof civicState>;
export const state = (s: City) => s.civic ?? civicState();
export const isStreet = (c?: Cell) => !!c && Object.hasOwn(b.minutes, c.kind);
export const overlay = (k: string) => b.overlays.includes(k);
export const adjacent = (c: Cell): Point[] => [
  [c.x - 1, c.z],
  [c.x + 1, c.z],
  [c.x, c.z - 1],
  [c.x, c.z + 1],
];
const at = (s: City, [x, z]: Point) => s.cells[x + "," + z];
const id = (c: Cell) => c.x + "," + c.z;
const near = (s: City, c: Cell) =>
  adjacent(c)
    .map((p) => at(s, p))
    .filter((v): v is Cell => isStreet(v));
export const frontage = (s: City, c: Cell) =>
  c.kind === "flat"
    ? [
        c,
        { ...c, x: c.x + 1 },
        { ...c, z: c.z + 1 },
        { ...c, x: c.x + 1, z: c.z + 1 },
      ].flatMap((n) => near(s, n))
    : near(s, c);
const reach: Record<string, [string, number]> = {
  station: ["police", b.rangeLarge],
  hospital: ["clinic", b.rangeLarge],
  brigade: ["fire", b.rangeLarge],
  secondary: ["school", b.rangeSecondary],
  pond: ["park", b.ranges.park],
};
export const network = (s: City) => {
  const maps: Record<string, Map<string, number>> = {};
  for (const name of Object.keys(b.ranges)) maps[name] = new Map();
  // Remaining minutes propagate from all facilities. A faster path supersedes a slower one.
  for (const [name, map] of Object.entries(maps)) {
    const queue: Cell[] = [];
    function visit(c: Cell, left: number) {
      if (left < 0 || (map.get(id(c)) ?? -1) >= left) return;
      map.set(id(c), left);
      queue.push(c);
    }
    for (const c of Object.values(s.cells)) {
      const [kind, limit] = reach[c.kind] ?? [
        c.kind,
        b.ranges[name as keyof typeof b.ranges],
      ];
      if (name !== kind) continue;
      for (const street of near(s, c)) visit(street, limit);
    }
    for (let i = 0; i < queue.length; i++) {
      const c = queue[i],
        remaining = map.get(id(c))!;
      for (const n of near(s, c))
        visit(n, remaining - b.minutes[n.kind as keyof typeof b.minutes]);
    }
  }
  return maps;
};
export const headcount = (c: Cell) =>
  c.kind === "flat" && c.tier
    ? b.flatSize
    : c.kind === "home"
      ? r.capacity[c.tier]
      : 0;
export function utilities(s: City) {
  const u = state(s),
    count: Record<string, number> = {};
  let drain = b.base,
    monthly = 0,
    pop = 0;
  for (const c of Object.values(s.cells)) {
    count[c.kind] = (count[c.kind] || 0) + 1;
    pop += headcount(c);
    monthly += b.monthly[c.kind as keyof typeof b.monthly] || 0;
    drain += b.drain[c.kind as keyof typeof b.drain] || 0;
    if (c.mods?.includes("pipe")) drain += b.drain.pipe;
  }
  drain = Math.min(drain, b.maximum);
  const leak = s.hour - u.pipes >= b.leakYears * r.days * time.day;
  const water = !u.waterOff && !leak && (s.water || !!count.plant);
  const solar =
    !!count.solar &&
    timeOfDay(s) >= b.sunrise &&
    timeOfDay(s) < b.sunset;
  const collect = !!(count.bin && count.truck && count.transfer);
  const disposal =
    !!count.burn || (!!count.dump && u.fill < b.fill * count.dump);
  const clean = collect && disposal;
  const local = solar || count.gas || (count.burn && collect);
  const power = !u.powerOff && !!(s.water || local);
  const cost = Math.round(
    monthly / r.month +
      pop *
        ((power && !local ? b.gridFee : 0) +
          (water && !count.plant ? b.waterFee : 0)),
  );
  return {
    power,
    water,
    leak,
    count,
    drain,
    flood: u.storm && drain < b.storm,
    collect,
    disposal,
    clean,
    cost,
    pop,
    solar,
  };
}
export type Issue =
  "water" | "power" | "flood" | "waste" | "wire" | "dark" | "sewage" | "walk";
export type Resident = {
  x: number;
  z: number;
  size: number;
  parts: number[];
  group: number;
  income: number;
  access: Record<string, boolean>;
  issues: Issue[];
  burdened: boolean;
  rent: number;
};
export function personal(p: Resident, index: number) {
  const group = (p.group + index) % b.groups,
    parts = [...p.parts];
  const focus = b.groupFocus[group];
  parts[focus] = Math.max(
    0,
    Math.min(
      r.percent,
      parts[focus] + (parts[focus] >= r.levelMood ? b.bonus : -b.penalty),
    ),
  );
  return { group, parts, mood: Math.round(happiness(parts)) };
}
// Land value index around a tile: parks lift it, dumps and burners lower it, and a flooded
// city loses value everywhere. 1 means an ordinary plot.
export function landFn(s: City, flood = false) {
  const working = linked(s);
  const parks: Point[] = [],
    dumps: Point[] = [],
    stations: Point[] = [];
  for (const c of Object.values(s.cells)) {
    if (tourism.rail.kinds.includes(c.kind) && working.has(c.x + "," + c.z)) stations.push([c.x, c.z]);
    if (c.kind === "park" || c.kind === "pond" || c.kind === "tree") parks.push([c.x, c.z]);
    if (c.kind === "dump" || c.kind === "burn" || c.kind === "factory") dumps.push([c.x, c.z]);
  }
  const near = (list: Point[], x: number, z: number, range: number) =>
    list.some(([a, c]) => Math.hypot(a - x, c - z) <= range);
  return (x: number, z: number) =>
    1 +
    (near(parks, x, z, f.land.parkRange) ? f.land.park : 0) +
    (near(dumps, x, z, f.land.dumpRange) ? f.land.dump : 0) +
    (near(stations, x, z, tourism.rail.radius) ? tourism.rail.landBoost : 0) +
    (flood ? f.land.flood : 0);
}
export function report(s: City) {
  const u = state(s),
    supply = utilities(s),
    land = landFn(s, supply.flood),
    maps = network(s),
    people: Resident[] = [],
    parts = weights.map(() => 0);
  const issues = new Map<Issue, Resident>(),
    votes: Record<string, number> = {},
    coverage: Record<string, number> = {};
  let landSum = 0,
    burdened = 0;
  const active = (k: Issue) =>
    k === "water" || k === "power" || (u.relief[k] || 0) <= s.hour;
  for (const c of Object.values(s.cells)) {
    const size = headcount(c);
    if (!size) continue;
    const roads = frontage(s, c);
    const access: Record<string, boolean> = {};
    for (const [name, map] of Object.entries(maps)) {
      access[name] = roads.some((n) => map.has(id(n)));
      coverage[name] = (coverage[name] || 0) + (access[name] ? size : 0);
      if (!access[name]) votes[name] = (votes[name] || 0) + size;
    }
    const has = (k: string) => roads.some((n) => n.mods?.includes(k));
    const problems: Issue[] = [];
    function issue(k: Issue, condition: boolean) {
      if (condition && active(k)) problems.push(k);
    }
    issue("water", !supply.water);
    issue("power", !supply.power);
    issue("flood", supply.flood);
    issue("waste", !supply.clean || !access.bin);
    issue("wire", !has("buried"));
    issue("walk", !has("walk"));
    issue("dark", !has("lamp") && !s.fixed);
    issue("sewage", !supply.count.sewage);
    const bad = (k: Issue) => problems.includes(k);
    const a = b.scores;
    const klass =
      c.tier === 3 && access.school && access.park
        ? 2
        : c.tier > 1 || c.kind === "flat"
          ? 1
          : 0;
    const idx = land(c.x, c.z),
      rent = Math.round(
        (c.kind === "flat" ? f.flatRent : f.privateRent[c.tier]) * idx,
      ),
      late = rent / b.income[klass] > f.burden;
    landSum += idx * size;
    if (late) burdened += size;
    const scores = [
      Math.max(0, (bad("water") ? a.dry : a.housing) - Number(late) * f.burdenPenalty),
      bad("power") ? a.outage : s.rates[1] > a.taxLimit ? a.highTax : a.work,
      bad("flood") ? a.flood : bad("walk") ? a.noWalk : a.good,
      Math.max(
        0,
        r.percent -
          Number(bad("waste")) * a.trash -
          Number(bad("wire")) * a.wire -
          Number(bad("sewage")) * a.dirty -
          Number(!!supply.count.gas || !!supply.count.dump || !!supply.count.factory) * a.pollution -
          hazePenalty(s),
      ),
      a.basic +
        Number(access.police) * a.police +
        Number(access.fire) * a.fire +
        Number(!bad("dark")) * a.light +
        Number(has("cctv")) * a.camera -
        justicePenalty(s.justice, s),
      access.clinic ? a.good : a.unserved,
      access.school ? a.good : a.noSchool,
      access.park ? a.good : a.unserved,
    ];
    const p = {
      x: c.x,
      z: c.z,
      size,
      parts: scores,
      group: Math.abs(c.x + c.z) % b.groups,
      income: klass,
      access,
      issues: problems,
      burdened: late,
      rent,
    };
    people.push(p);
    for (const k of problems) if (!issues.has(k)) issues.set(k, p);
    for (const [dept, part] of Object.entries(f.budget.parts))
      scores[part] = Math.max(
        0,
        Math.min(
          r.percent,
          scores[part] + ((s.budget?.[dept] ?? f.budget.start) - f.budget.start) * f.budget.mood,
        ),
      );
    if (s.billboards)
      scores[3] = Math.max(0, scores[3] - f.sign.beauty);
    for (let i = 0; i < parts.length; i++) parts[i] += scores[i] * size;
  }
  for (const name of Object.keys(coverage))
    coverage[name] = Math.floor(
      (coverage[name] * r.percent) / Math.max(1, supply.pop),
    );
  const average = parts.map((v) => Math.round(v / Math.max(1, supply.pop)));
  return {
    maps,
    people,
    issues,
    votes,
    coverage,
    parts: average,
    landIndex: supply.pop ? landSum / supply.pop : 1,
    burdened,
    supply,
    mood: supply.pop ? Math.round(happiness(average)) : r.mood,
  };
}
// Weight of one resolved complaint by how fast it was fixed (in game hours): full credit within
// repairGood hours, falling to satisfyFloor at satisfySlow times that, never zero.
export function speedWeight(hours: number) {
  const fast = b.repairGood,
    slow = fast * b.satisfySlow;
  if (hours <= fast) return 1;
  const t = Math.min(1, (hours - fast) / (slow - fast));
  return 1 - (1 - b.satisfyFloor) * t;
}
// Old saves have no score: treat their slow fixes as the floor weight.
export const scoreOf = (u: Civic) => u.score ?? u.good + (u.closed - u.good) * b.satisfyFloor;
// Complaint statistics: resolved share, average resolve time in game hours, satisfaction (0 to
// 100) as the speed weighted share of all complaints, resolved or still open.
export function complaintStats(u: Civic, open: number) {
  const total = u.closed + open;
  return {
    total,
    closed: u.closed,
    share: total ? Math.round((100 * u.closed) / total) : 0,
    average: u.closed ? u.hours / u.closed : 0,
    satisfaction: total ? Math.round((100 * scoreOf(u)) / total) : 100,
  };
}
// "2 วัน 5 ชม." style text for game hours (24 hours to a day).
export function duration(hours: number) {
  const h = Math.round(hours),
    d = Math.floor(h / 24);
  return (d ? d + " วัน " : "") + (h % 24) + " ชม.";
}
// A complaint closes only when its real cause is gone. A repair team gives relief for a while
// and hides the pin, but the complaint stays open until the facility is built.
export function reconcile(s: City) {
  const u = state(s),
    open = { ...u.opened },
    temporary = Object.values(u.relief).some((t) => t > s.hour),
    current = temporary ? report({ ...s, civic: { ...u, relief: {} } }).issues : report(s).issues;
  let { closed, hours, good } = u,
    score = scoreOf(u);
  for (const [k, start] of Object.entries(open))
    if (!current.has(k as Issue)) {
      closed++;
      hours += s.hour - start;
      if (s.hour - start <= b.repairGood) good++;
      score += speedWeight(s.hour - start);
      delete open[k];
    }
  for (const k of current.keys()) open[k] ??= s.hour;
  return { ...s, civic: { ...u, opened: open, closed, hours, good, score } };
}
export function repair(s: City, k: Issue) {
  const price = s.mode === r.free ? 0 : b.repair;
  if (!report(s).issues.has(k) || s.cash < price) return s;
  const u = state(s);
  return reconcile({
    ...s,
    cash: s.cash - price,
    civic: {
      ...u,
      ...(k === "water"
        ? { waterOff: false, pipes: s.hour }
        : k === "power"
          ? { powerOff: false }
          : k === "waste"
            ? { waste: 0 }
            : {}),
      relief: { ...u.relief, [k]: s.hour + b.relief },
    },
  });
}
export function validCivic(u: Civic | undefined) {
  if (u === undefined) return true;
  return (
    !!u &&
    [u.waterOff, u.powerOff, u.storm].every((v) => typeof v === "boolean") &&
    [u.fill, u.waste, u.pipes, u.closed, u.hours, u.good].every(
      (n) => Number.isFinite(n) && n >= 0,
    ) &&
    (u.score === undefined || (Number.isFinite(u.score) && u.score >= 0 && u.score <= u.closed + 1e-6)) &&
    [u.opened, u.relief].every(
      (o) =>
        o &&
        typeof o === "object" &&
        Object.entries(o).every(
          ([k, v]) =>
            [
              "water",
              "power",
              "flood",
              "waste",
              "wire",
              "dark",
              "sewage",
              "walk",
            ].includes(k) &&
            Number.isFinite(v) &&
            v >= 0,
        ),
    )
  );
}
