import {
  cityRules as r,
  time,
  economy,
  traffic,
  finance,
  insight,
  progress,
  tourism,
  events as eventsCfg,
  tourism as tourismCfg,
  medals as medalCfg,
  trade as tradeCfg,
} from "../config/balance";
import { services as b } from "../config/balance";
import {
  frontage,
  state,
  report,
  isStreet,
  overlay,
  validCivic,
  type Civic,
} from "./services";
import { demolishArea } from "./demolition";
import { linked, trains } from "./rail";
import { earned, award, validMedals } from "./medals";
import { trade as tradeOf, validTrade, sprawl, informal } from "./trade";
import { dayOfJustice, validJustice, type Justice } from "./justice";
import { rollFor, apply, expire, shock, validEvents, type Active, type Logged } from "./events";
import { tourismText, safetyText, medalText } from "../i18n/th";
import { visitors, trail, festivals, validTourism, erode } from "./tourism";
import { promote, popularity, sample, trim, validProgress, type Sample, type Election } from "./progress";
import { balanceIndex, livable, keep, weeklyNews, validInsight, type News } from "./insight";
import { scorecard, dayOfGovernor, grant, closeYear, validGovernor, growthBlock, verdictOf, type Governor, type Verdict } from "./governor";
import { labour } from "./progress";
import { chain, bank, demandBoost, validProducts, type Sales } from "./products";
import { inSeason, festOn } from "./tourism";
import { governorText } from "../i18n/th";
import {
  budgetDelta,
  climate,
  interestDaily,
  rentals,
  service,
  signTax,
  validEconomy,
  validRent,
  type Loan,
} from "./economy";
import { plan as trafficPlan, fares, tolls } from "./traffic";
import { terrain, district } from "./land";
import { owns, isOpen } from "./territory";
import { territory as landRules } from "../config/balance";
export type Tool = keyof typeof r.prices;
export type Point = [number, number];
export type Cell = {
  x: number;
  z: number;
  kind: Exclude<Tool, "water" | "signal" | "demolish"> | "main";
  tier: number;
  age: number;
  signal?: boolean;
  green?: number;
  duty?: boolean;
  rent?: number;
  mods?: string[];
  lot?: string;
};
export type Plan = { tool: Tool; a: Point; b: Point };
export const key = (x: number, z: number) => x + "," + z;
export const road = (c?: Cell) => isStreet(c);
export const around = (x: number, z: number): Point[] => [
  [x - 1, z],
  [x + 1, z],
  [x, z - 1],
  [x, z + 1],
];
export function create(start = 0, mode = 1, guide = true, open = false) {
  const [cx, cz] = r.starts[start],
    cells: Record<string, Cell> = {};
  for (let x = cx - r.roadHalf; x <= cx + r.roadHalf; x++)
    cells[key(x, cz)] = { x, z: cz, kind: "main", tier: 0, age: 0 };
  return {
    version: 1,
    civic: undefined as Civic | undefined,
    start,
    mode,
    cells,
    hour: time.start,
    cash: r.funds[mode],
    debt: mode === 2 ? r.hardDebt : 0,
    water: false,
    fixed: false,
    guide,
    level: 1,
    rates: r.baseDemand.map(() => economy.tax * r.percent).map(Math.round),
    land: [...r.landRates],
    lastLand: 0,
    loans: 0,
    fare: traffic.fare.start as number | undefined,
    policies: [] as string[] | undefined,
    loanBook: undefined as Loan[] | undefined,
    budget: undefined as Record<string, number> | undefined,
    owned: undefined as number[] | undefined,
    open: (open || undefined) as boolean | undefined,
    billboards: undefined as boolean | undefined,
    law: undefined as boolean | undefined,
    hotel: undefined as number | undefined,
    vhour: undefined as number | undefined,
    livable: undefined as number | undefined,
    tourists: undefined as number | undefined,
    lastTourists: undefined as number | undefined,
    justice: undefined as Justice | undefined,
    ppp: undefined as boolean | undefined,
    deal: undefined as number | undefined,
    beachFest: undefined as number | undefined,
    medals: undefined as { key: string; day: number }[] | undefined,
    ended: undefined as number | undefined,
    greenBelt: undefined as boolean | undefined,
    events: undefined as Active[] | undefined,
    eventLog: undefined as Logged[] | undefined,
    prep: undefined as string[] | undefined,
    alertDay: undefined as number | undefined,
    popularity: undefined as number | undefined,
    history: undefined as Sample[] | undefined,
    polls: undefined as number[] | undefined,
    elections: undefined as Election[] | undefined,
    news: undefined as News[] | undefined,
    weekPeople: undefined as number | undefined,
    governor: undefined as Governor | undefined,
    verdict: undefined as Verdict | undefined,
    products: undefined as Sales | undefined,
  };
}
export type City = ReturnType<typeof create>;
export const date = (hour: number) =>
  new Date(Date.UTC(r.year, 0, 1 + Math.floor(hour / time.day)));
export function quote(s: City, { tool, a, b: end }: Plan) {
  if (tool === "demolish") return demolishArea(s, a, end);
  let positions: Point[] = [];
  const [x, z] = a,
    [u, v] = end;
  if (tool === "flat")
    positions = [
      [x, z],
      [x + 1, z],
      [x, z + 1],
      [x + 1, z + 1],
    ];
  else if (
    tool === "soi" ||
    tool === "road" ||
    traffic.roads.includes(tool) ||
    overlay(tool)
  ) {
    const horizontal = Math.abs(u - x) >= Math.abs(v - z);
    for (let i = 0; i <= Math.abs(horizontal ? u - x : v - z); i++)
      positions.push([
        horizontal ? x + i * Math.sign(u - x) : x,
        horizontal ? z : z + i * Math.sign(v - z),
      ]);
  } else if (tool === "home" || tool === "shop") {
    for (let i = Math.min(x, u); i <= Math.max(x, u); i++)
      for (let j = Math.min(z, v); j <= Math.max(z, v); j++)
        positions.push([i, j]);
  } else if (tool !== "water") positions = [a];
  const adjacent = (i: number, j: number) =>
    around(i, j).filter(([p, q]) => road(s.cells[key(p, q)])).length;
  if (traffic.roads.includes(tool))
    positions = positions.filter(([i, j]) => !road(s.cells[key(i, j)]));
  const level = b.locks[tool as keyof typeof b.locks] || 1,
    isle = tool === "poolvilla",
    has = (...kinds: string[]) => Object.values(s.cells).some((c) => kinds.includes(c.kind)),
    beachNear = (i: number, j: number) => Object.values(s.cells).some((c) => c.kind === "beach" && Math.hypot(c.x - i, c.z - j) <= tourismCfg.beach.reach);
  const shore = (x: number, z: number) =>
    [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]].some(([i, j]) =>
      ["river", "canal", "sea"].includes(terrain(i + 0.5, j + 0.5)),
    );
  // Land takes every tool. Water takes only the water tools, and only beside land. The island
  // takes pool villas always and everything else once the map is open.
  const ground = (i: number, j: number) => {
    const t = terrain(i + 0.5, j + 0.5);
    if (t === "island") return isle || isOpen(s);
    if (isle) return false;
    if (t === "land") return true;
    return landRules.waterTools.includes(tool) &&
      [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]].some(([p, q]) => ["land", "island"].includes(terrain(p + 0.5, q + 0.5)));
  };
  const onIsland = positions.some(([i, j]) => terrain(i + 0.5, j + 0.5) === "island");
  const roadside =
    (tool === "win" || tool === "busstop") &&
    !around(a[0], a[1]).some(([p, q]) => road(s.cells[key(p, q)]));
  const blocked =
    s.level < level
      ? "lockedLevel"
      : overlay(tool) &&
          positions.some(
            ([x, z]) =>
              !road(s.cells[key(x, z)]) ||
              s.cells[key(x, z)].mods?.includes(tool),
          )
        ? "streetOnly"
        : tool === "water"
          ? s.water
            ? "taken"
            : ""
          : !positions.length
            ? "taken"
            : positions.some(
                  ([i, j]) =>
                    !isle && !owns(s, i + 0.5, j + 0.5),
                )
              ? "locked"
              : positions.some(
                    ([i, j]) =>
                      !ground(i, j) ||
                      (i >= 4 && i < 10 && j === 1) ||
                      (i >= 11 && i <= 24 && j >= -8 && j <= 8),
                  )
                ? "wet"
                : positions.some(([i, j]) => {
                      const c = s.cells[key(i, j)];
                      if (overlay(tool)) return false;
                      return tool === "signal"
                        ? !road(c) || c.signal || adjacent(i, j) < 3
                        : !!c;
                    })
                  ? tool === "signal"
                    ? "junction"
                    : "taken"
                  : "";
  const error =
    blocked ||
    (roadside ? "needRoad" : "") ||
    (tool === "pier" && !shore(a[0], a[1]) ? "needWater" : "") ||
    ((tool === "ferry" || tool === "bridge") && !shore(a[0], a[1]) ? "needWater" : "") ||
    (tool === "beach" && !shore(a[0], a[1]) && !beachNear(a[0], a[1]) ? "needCoast" : "") ||
    (["bungalow", "resort", "beachshop"].includes(tool) && !beachNear(a[0], a[1]) ? "needBeach" : "") ||
    ((isle || onIsland) && !has("ferry", "bridge") ? "needFerry" : "");
  return {
    positions,
    error,
    cost:
      s.mode === r.free
        ? 0
        : r.prices[tool] * (tool === "water" ? 1 : positions.length),
  };
}
export function build(s: City, p: Plan) {
  if (p.tool === "demolish") {
    const q = demolishArea(s, p.a, p.b);
    return q.error ? null : q.next;
  }
  const { positions, cost, error } = quote(s, p);
  if (error || cost > s.cash) return null;
  const cells = { ...s.cells };
  for (const [x, z] of positions) {
    const k = key(x, z);
    if (overlay(p.tool))
      cells[k] = { ...cells[k], mods: [...(cells[k].mods || []), p.tool] };
    else if (p.tool === "signal") cells[k] = { ...cells[k], signal: true };
    else if (p.tool !== "water")
      cells[k] = {
        x,
        z,
        kind: p.tool,
        tier: 0,
        age: 0,
        ...(p.tool === "flat" ? { lot: key(...p.a) } : {}),
      };
  }
  return {
    ...s,
    cells,
    cash: s.cash - cost,
    water: s.water || p.tool === "water",
  };
}
export function demand(
  people: number,
  shops: number,
  rates: number[],
  shift = 0,
) {
  const jobs = shops * r.shopJobs;
  return r.baseDemand.map((base, i) =>
    Math.max(
      0,
      Math.min(
        r.percent,
        Math.round(
          base +
            (i === 0
              ? Math.min(15, jobs - people) / 4
              : i === 1
                ? Math.min(40, (people - jobs) / 2)
                : people / 20) -
            rates[i] * r.taxPenalty -
            (i === 0 ? shift * finance.climate.demand : 0),
        ),
      ),
    ),
  );
}
export function stats(s: City, analysis = report(s)) {
  let people = 0,
    shops = 0,
    roads = 0,
    services = 0,
    police = 0,
    clinic = 0,
    homes = 0,
    lights = 0,
    duty = 0,
    soi = 0,
    wood = 0,
    town = 0,
    mixed = 0,
    retail = 0;
  for (const c of Object.values(s.cells)) {
    if (c.kind === "flat" && c.tier) people += b.flatSize;
    if (c.kind === "home") {
      homes++;
      people += r.capacity[c.tier];
      if (c.tier === 1) wood++;
      if (c.tier === 2) town++;
      if (c.tier === 3) {
        shops++;
        mixed++;
      }
    }
    if (c.kind === "shop" && c.tier) shops++;
    // A convenience store or mall trades and employs like several small shops.
    if (r.retail[c.kind]) {
      shops += r.retail[c.kind];
      retail += r.retail[c.kind];
    }
    if (traffic.roads.includes(c.kind))
      roads += r.prices[c.kind as keyof typeof r.prices];
    if (c.kind === "soi") soi++;
    if (c.kind === "police") police++;
    if (c.kind === "clinic") clinic++;
    if (c.signal) lights++;
    if (c.signal && c.duty) duty++;
  }
  services = police * r.policeMonthly + clinic * r.clinicMonthly;
  const penalty = (s.policies ?? []).reduce(
    (n, p) => n + (traffic.policies[p]?.business ?? 0),
    0,
  );
  const commerce = tradeOf(s, shops);
  const working = linked(s),
    stations = Object.values(s.cells).filter((c) => working.has(key(c.x, c.z))),
    railFare = Math.round(
      analysis.people
        .filter((p) => stations.some((st) => Math.hypot(p.x - st.x, p.z - st.z) <= tourism.rail.radius))
        .reduce((n, p) => n + p.size, 0) *
        tourism.rail.share *
        tourism.rail.fare,
    );
  const income = Math.round((people * r.wage * s.rates[0]) / r.percent),
    business = Math.round(
      ((((shops-mixed)*r.sales+mixed*r.shophouseSales) * s.rates[1]) / r.percent) * (1 - penalty) * (1 + (1 - commerce.importShare) * tradeCfg.importMarkup) * (1 - (shock(s) ? eventsCfg.kinds.slowdown.cut! * (shock(s)!.prepared ? eventsCfg.prepCut : 1) : 0)),
    );
  const upkeep = Math.round(
    (roads * r.roadAnnual) / r.days +
      services / r.month +
      analysis.supply.cost +
      duty * traffic.dutyDaily +
      (s.policies ?? []).reduce(
        (n, p) => n + (traffic.policies[p]?.cost ?? 0),
        0,
      ) +
      budgetDelta(s),
  );
  const lease = rentals(s, analysis.people),
    interest = interestDaily(s);
  const homesValue = analysis.people.reduce(
    (sum, p) =>
      sum +
      (frontage(s, s.cells[key(p.x, p.z)]).some((n) =>
        n.mods?.includes("buried"),
      )
        ? b.assetBonus
        : 1) *
        (s.cells[key(p.x, p.z)].kind === "flat"
          ? b.flatSize / r.capacity[1]
          : 1),
    0,
  );
  const land = Math.round(
    ((homesValue * r.homeValue * s.land[0] + shops * r.shopValue * s.land[1]) /
      r.percent) *
      analysis.landIndex,
  );
  const trip = visitors(s, analysis),
    sign = signTax(s, shops);
  const mood = analysis.mood,
    flow = people ? trafficPlan(s) : undefined,
    transit = flow ? fares(s, flow) + (s.ppp ? 0 : tolls(flow)) : 0;
  return {
    people,
    shops,
    homes,
    wood,
    town,
    mixed,
    soi,
    lights,
    police,
    clinic,
    income,
    business,
    upkeep,
    land,
    fares: transit,
    rent: lease.total,
    tourism: trip.income + trip.hotelTax,
    trade: commerce,
    railFare,
    trains: trains(s),
    retail,
    output: Math.round(people * r.wage + (shops - mixed) * r.sales + mixed * r.shophouseSales),
    trip,
    leases: lease.list,
    interest,
    sign,
    burdened: analysis.burdened,
    informal: informal(analysis.burdened),
    net: income + business + transit + railFare + lease.total + trip.income + trip.hotelTax + commerce.cityIncome - upkeep - interest,
    mood,
    demand: demand(people, shops, s.rates, climate(s.hour).shift),
  };
}
export function stage(s: City, m = stats(s)) {
  const cells = Object.values(s.cells);
  if (!s.guide) return r.tutorialEnd;
  if (
    !cells.some(
      (c) =>
        c.kind === "soi" &&
        around(c.x, c.z).some(([i, j]) => s.cells[key(i, j)]?.kind === "main"),
    )
  )
    return 0;
  if (!m.homes || !cells.some((c) => c.kind === "shop") || !s.water) return 1;
  if (!m.police || !m.clinic) return 2;
  if (!m.lights) return 3;
  return s.fixed ? r.tutorialEnd : 4;
}
// Advance a single simulation interval. Settlement and tax dates use UTC.
export function step(s: City, hours: number): City {
  const next = { ...s, hour: s.hour + hours, cells: { ...s.cells } },
    analysis = report(s),
    m = stats(s, analysis);
  const shops = Object.values(s.cells).filter(
    (c) => c.kind === "shop" && c.tier,
  );
  const late = new Set(
      analysis.people.filter((p) => p.burdened).map((p) => key(p.x, p.z)),
    ),
    dayNumber = Math.floor(next.hour / time.day),
    monthEnd =
      dayNumber !== Math.floor(s.hour / time.day) &&
      dayNumber % finance.burdenMonth === 0;
  for (const [k, c] of Object.entries(s.cells)) {
    if (c.kind === "flat" && c.lot === k) {
      const streets = frontage(s, c);
      const ok =
        analysis.supply.power &&
        analysis.supply.water &&
        ["school", "police", "clinic"].every((name) =>
          streets.some((n) => analysis.maps[name].has(key(n.x, n.z))),
        );
      const age = ok ? c.age + hours : c.age;
      next.cells[k] = {
        ...c,
        age,
        tier: c.tier || Number(ok && age >= r.delay),
      };
      continue;
    }
    if (finance.rentals[c.kind]) {
      next.cells[k] = { ...c, age: c.age + hours };
      continue;
    }
    if (c.kind !== "home" && c.kind !== "shop") continue;
    const neighbors = around(c.x, c.z).map(([x, z]) => s.cells[key(x, z)]);
    if (!neighbors.some(road) || (!s.water && !analysis.supply.count.plant)) {
      next.cells[k] = { ...c, tier: 0, age: 0 };
      continue;
    }
    if (!analysis.supply.power || !analysis.supply.water) continue;
    if (!c.tier && !m.demand[Number(c.kind === "shop")]) continue;
    let tier = c.tier,
      age = c.age + hours;
    if (!tier && age >= r.delay) tier = 1;
    if (
      c.kind === "home" &&
      tier &&
      age >= r.delay * 2 &&
      shops.some((b) => Math.hypot(c.x - b.x, c.z - b.z) <= r.radius)
    )
      tier =
        age >= r.delay * 3 &&
        neighbors.some((n) => n?.kind === "main" || n?.kind === "avenue" || n?.kind === "boulevard") &&
        m.people >= r.footfall
          ? 3
          : 2;
    // Growth order: jobs first, then health, safety and schools, before each higher tier.
    if (c.kind === "home" && tier > c.tier && tier > 1) {
      const streets = frontage(s, c),
        has: Record<string, boolean> = { jobs: true };
      for (const need of ["clinic", "police", "school"]) has[need] = streets.some((n) => analysis.maps[need].has(key(n.x, n.z)));
      let reach = Math.max(c.tier, 1);
      while (reach < tier && !growthBlock(reach, has, m.people)) reach++;
      tier = reach;
    }
    // Households that cannot afford the rent stop upgrading and slowly move out.
    if (late.has(k)) {
      if (tier > c.tier) tier = c.tier;
      if (monthEnd && c.kind === "home" && tier > 1) {
        tier--;
        age = 0;
      }
    }
    next.cells[k] = { ...c, tier, age };
  }
  const populationChanged = Object.keys(s.cells).some(
    (k) => s.cells[k].tier !== next.cells[k].tier,
  );
  const outcome = populationChanged ? report(next) : analysis;
  const after = populationChanged ? stats(next, outcome) : m;
  if (
    s.level === 2 &&
    after.people >= b.threshold &&
    outcome.coverage.school >= b.coverage &&
    outcome.coverage.clinic >= b.coverage
  ) {
    next.level = 3;
    next.cash += b.reward;
  }
  if (Math.floor(s.hour / time.day) !== Math.floor(next.hour / time.day)) {
    const u = state(s),
      q = outcome.supply;
    next.civic = {
      ...u,
      waste: q.clean ? 0 : u.waste + q.pop,
      fill:
        u.fill +
        (q.clean && !q.count.burn
          ? Math.ceil(q.pop / (q.count.recycle ? 2 : 1))
          : 0),
    };
  }
  if (Math.floor(s.hour / time.day) !== Math.floor(next.hour / time.day)) {
    const dayNo = Math.floor(next.hour / time.day),
      balance = balanceIndex(next, outcome, after),
      run = livable(s.livable ?? 0, balance.index);
    next.livable = run.days;
    if (run.paid && s.mode !== r.free) {
      next.cash += insight.reward;
      next.news = keep(next.news, [{ day: dayNo, paper: 0, text: "เมืองน่าอยู่! ได้รับรางวัล Livable City ฿" + insight.reward.toLocaleString("th-TH") }]);
    }
    if (dayNo > 0 && dayNo % r.days === 0)
      for (const id of erode(next)) {
        delete next.cells[id];
        next.news = keep(next.news, [{ day: dayNo, paper: 1, text: tourismCfg.beach.erosion.news + " หนึ่งช่อง (ปลูกป่าชายเลนหรือสร้างเขื่อนกันคลื่นเพื่อกันไว้)" }]);
      }
    if (dayNo > 0 && dayNo % r.days === 0)
      for (const id of sprawl(next).slice(0, 1)) {
        next.cells[id] = { ...next.cells[id], kind: "home", tier: 0, age: 0 };
        next.news = keep(next.news, [{ day: dayNo, paper: 1, text: "ชาวนาขายที่ให้หมู่บ้านจัดสรร นาข้าวกลายเป็นย่านที่อยู่อาศัย (ตั้งผังเมืองสีเขียวเพื่อกันไว้)" }]);
      }
    next.justice = dayOfJustice(next, outcome, s.justice);
    const expired = expire(next);
    next.events = expired.events;
    next.civic = expired.civic ?? next.civic;
    const kind = rollFor(dayNo, s.start, s.mode);
    if (kind) {
      const hit = apply(next, kind, dayNo, outcome);
      Object.assign(next, hit);
      next.news = keep(next.news, [{ day: dayNo, paper: 2, text: "เหตุการณ์: " + safetyText.names[kind] + (hit.eventLog?.at(-1)?.prepared ? " (เตรียมรับมือไว้แล้ว)" : "") }]);
    }
    next.tourists = trail(s.tourists, after.trip.served);
    // Festivals: pay by readiness on the day, warn 60 and 30 days ahead.
    for (const f of festivals(next, outcome)) {
      const spec = [...tourism.festivals, ...tourism.worldEvents].find((x) => x.key === f.key)!;
      if (f.left === 0) {
        const good = f.readiness >= tourism.lowReadiness,
          pay = Math.round(f.revenue * f.readiness);
        if (s.mode !== r.free && good) next.cash += pay;
        next.news = keep(next.news, [{ day: dayNo, paper: 2, text: "งาน" + tourismText.names[spec.key] + (good ? " จัดสำเร็จ ได้รายได้ ฿" + pay.toLocaleString("th-TH") : " วุ่นวาย ความพร้อมเพียง " + Math.round(f.readiness * 100) + "% คนบ่นกันทั้งเมือง") }]);
      } else if (tourism.alerts.includes(f.left))
        next.news = keep(next.news, [{ day: dayNo, paper: 2, text: "อีก " + f.left + " วันถึงงาน" + tourismText.names[spec.key] + " ความพร้อม " + Math.round(f.readiness * 100) + "%" }]);
    }
    if (dayNo % progress.history.every === 0)
      next.history = trim(s.history, sample(dayNo, next, after, balance.index), progress.history.keep);
    // Governor scorecard: letters for results that stay low, and the grant every January.
    const card = scorecard(next, outcome, after),
      ruled = dayOfGovernor(s.governor, card.raw, dayNo);
    next.governor = ruled.gov;
    for (const l of ruled.fresh)
      next.news = keep(next.news, [{ day: dayNo, paper: 1, text: governorText.letterNews.replace("{kpi}", governorText.kpi[l.kpi]).replace("{days}", String(progress.governor.letterDays)) }]);
    for (const k of ruled.closed)
      next.news = keep(next.news, [{ day: dayNo, paper: 0, text: governorText.closedNews.replace("{kpi}", governorText.kpi[k]) }]);
    // Community products: today's profit joins the month; the month pays out on the 1st.
    const goods = chain(next.cells, card.scores.education, s.products?.invest, demandBoost(inSeason(next.hour), festOn(next)), next.hour),
      till = bank(s.products, goods.profit, next.hour);
    next.products = goods.lines.length || s.products ? till.sales : undefined;
    if (till.paid) {
      if (s.mode !== r.free) next.cash += till.paid;
      next.news = keep(next.news, [{ day: dayNo, paper: 0, text: governorText.productNews.replace("{money}", "฿" + till.paid.toLocaleString("th-TH")) }]);
    }
    if (dayNo > 0 && dayNo % r.days === 0) {
      const now = scorecard(next, outcome, after),
        pay = grant(after.people, now.approval, labour(after.people, after.shops).unemployment, now.letters.length);
      if (s.mode !== r.free) next.cash += pay.total;
      next.governor = closeYear(next.governor, dayNo, now.scores, now.approval, pay);
      if (next.governor.year && next.products) {
        next.governor.year = { ...next.governor.year, sales: next.products.year ?? 0 };
        next.products = { ...next.products, year: 0 };
      }
      next.news = keep(next.news, [{ day: dayNo, paper: 0, text: governorText.grantNews.replace("{money}", "฿" + pay.total.toLocaleString("th-TH")).replace("{pct}", (pay.pct > 0 ? "+" : "") + pay.pct) }]);
    }
    // Quarterly poll; an election every 4 years: a win pays a prize, a loss resets budgets.
    if (dayNo % Math.floor(r.days / 4) === 0) {
      const pop = popularity(after.mood, balance.index);
      next.popularity = pop;
      next.polls = trim(s.polls, pop, progress.poll.keep);
    }
    if (dayNo > 0 && dayNo % (progress.poll.electionYears * r.days) === 0) {
      // The vote is on the governor scorecard; the pass mark depends on the difficulty.
      const verdict = verdictOf(s.mode, scorecard(next, outcome, after).approval, dayNo),
        pop = verdict.approval,
        won = verdict.won;
      next.elections = trim(s.elections, { day: dayNo, won, popularity: pop } as Election, 50);
      if (s.mode !== r.free) next.verdict = verdict;
      if (!won) next.budget = undefined;
      next.news = keep(next.news, [{ day: dayNo, paper: 1, text: won ? "ผลเลือกตั้ง: ผู้ว่าฯ ได้ไปต่อ คะแนนนิยม " + pop + "%" : "ผลเลือกตั้ง: ผู้ว่าฯ คะแนนนิยม " + pop + "% งบประมาณถูกสภารีเซ็ตเป็น 100%" }]);
    }
    if (dayNo % insight.newsEvery === 0) {
      next.news = keep(next.news, weeklyNews(next, dayNo, outcome, after, s.weekPeople ?? after.people));
      next.weekPeople = after.people;
    }
  }
  if (
    s.level === 1 &&
    after.people >= r.levelPeople &&
    after.mood >= r.levelMood
  ) {
    next.level = 2;
    next.cash += r.reward;
  }
  if (
    Math.floor(s.hour / time.day) !== Math.floor(next.hour / time.day) &&
    s.mode !== r.free
  ) {
    const day = date(next.hour);
    next.cash += after.net;
    const book = service(s);
    next.cash -= book.paid - after.interest;
    next.loanBook = s.loanBook ? book.book : undefined;
    if (day.getUTCMonth() === r.april && day.getUTCDate() === 1) {
      next.lastLand = after.land;
      next.cash += after.land + after.sign;
    }
    // Council vote each 1 October: with low happiness it cuts budgets above 100%.
    if (
      day.getUTCMonth() === finance.budget.month &&
      day.getUTCDate() === 1 &&
      after.mood < finance.budget.vote &&
      s.budget
    )
      next.budget = Object.fromEntries(
        Object.entries(s.budget).map(([k, v]) => [
          k,
          Math.min(v, finance.budget.start),
        ]),
      );
    if (next.cash < 0) {
      next.cash += r.loan;
      next.debt += r.loan;
      next.loans++;
    }
  }
  const today = Math.floor(next.hour / time.day);
  if (today !== Math.floor(s.hour / time.day)) {
    const won = award(next, earned(next, outcome, after), today);
    if (won.fresh.length) {
      next.medals = won.medals;
      if (next.mode !== r.free) next.cash += won.fresh.length * medalCfg.reward;
      next.news = keep(next.news, won.fresh.map((key) => ({ day: today, paper: 0, text: "ได้รับเหรียญ: " + medalText.names[key] })));
    }
  }
  const promoted = promote(next, outcome, after);
  if (promoted.level >= progress.maxLevel && promoted.ended === undefined) promoted.ended = today;
  if (promoted.level !== next.level)
    promoted.news = keep(promoted.news, [{ day: Math.floor(next.hour / time.day), paper: 0, text: "เมืองเลื่อนเป็นระดับ" + progress.names[promoted.level - 1] }]);
  return promoted;
}
export function valid(s: City) {
  if (
    !s ||
    s.hour > 100000000 ||
    s.version !== 1 ||
    !Number.isInteger(s.start) ||
    !r.starts[s.start] ||
    !Number.isInteger(s.mode) ||
    r.funds[s.mode] === undefined ||
    (s.open !== undefined && typeof s.open !== "boolean") ||
    (s.owned !== undefined && !(Array.isArray(s.owned) && s.owned.length > 0 && s.owned.length < 100 && s.owned.every(Number.isInteger))) ||
    !s.cells ||
    typeof s.cells !== "object" ||
    Array.isArray(s.cells)
  )
    return false;
  if (
    !validEconomy(s) ||
    !validInsight(s) ||
    !validProgress(s) ||
    !validGovernor(s) ||
    !validProducts(s) ||
    !validTourism(s) ||
    !validTrade(s) ||
    !validMedals(s) ||
    !validJustice(s.justice) ||
    !validEvents(s) ||
    (s.vhour !== undefined &&
      !(Number.isFinite(s.vhour) && s.vhour >= 0 && s.vhour <= 1e9)) ||
    ![s.hour, s.debt, s.lastLand, s.loans].every(
      (n) => Number.isFinite(n) && n >= 0,
    ) ||
    // Free mode never takes the emergency loan, so its cash can sit below zero.
    !(Number.isFinite(s.cash) && (s.cash >= 0 || s.mode === r.free)) ||
    !validCivic(s.civic) ||
    !(Number.isInteger(s.level) && s.level >= 1 && s.level <= progress.maxLevel) ||
    ![s.water, s.guide, s.fixed].every((b) => typeof b === "boolean")
  )
    return false;
  if (
    !Array.isArray(s.rates) ||
    s.rates.length !== r.baseDemand.length ||
    !s.rates.every((n) => Number.isFinite(n) && n >= 0 && n <= r.taxCap) ||
    !Array.isArray(s.land) ||
    s.land.length !== 2 ||
    !s.land.every((n, i) => Number.isFinite(n) && n >= 0 && n <= r.landMax[i]) ||
    (s.policies !== undefined &&
      !(
        Array.isArray(s.policies) &&
        s.policies.every((p) => Object.hasOwn(traffic.policies, p))
      )) ||
    (s.fare !== undefined &&
      !(
        Number.isFinite(s.fare) &&
        s.fare >= traffic.fare.min &&
        s.fare <= traffic.fare.max
      ))
  )
    return false;
  return Object.entries(s.cells).every(
    ([k, c]) =>
      c &&
      Number.isInteger(c.x) &&
      Number.isInteger(c.z) &&
      k === key(c.x, c.z) &&
      owns(s, c.x + 0.5, c.z + 0.5) &&
      (c.kind === "main" ||
        (Object.hasOwn(r.prices, c.kind) &&
          !overlay(c.kind) &&
          !["water", "signal", "demolish"].includes(c.kind))) &&
      (!c.mods || (Array.isArray(c.mods) && c.mods.every(overlay))) &&
      Number.isInteger(c.tier) &&
      c.tier >= 0 &&
      c.tier < r.capacity.length &&
      Number.isFinite(c.age) &&
      c.age >= 0 &&
      (c.green === undefined ||
        (Number.isFinite(c.green) &&
          c.green >= traffic.greenMin &&
          c.green <= traffic.greenMax)) &&
      (c.duty === undefined || typeof c.duty === "boolean") &&
      validRent(c),
  );
}
