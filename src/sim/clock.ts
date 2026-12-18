import { restore } from "./demolition";
import { overlay, reconcile, repair, state, utilities } from "./services";
import { time, cityRules as r, cityRules, traffic, finance, events as eventsCfg, trade as tradeCfg, tourism as tourismCfg } from "../config/balance";
import { borrow, repay, climate, renovate } from "./economy";
import { buyLand, openMap } from "./territory";
import { settle } from "./governor";
import { investCost } from "./products";
import { visualAdvance } from "./model";
import { plan as trafficPlan, tolls } from "./traffic";
import {
  build,
  quote,
  stage,
  stats,
  step,
  key,
  valid,
  type City,
  type Plan,
} from "./city";
// The visual clock (time of day) runs apart from the economy calendar in city.hour.
let vis = 0;
let city: City,
  speed = time.normal,
  elapsed = 0,
  target = 0;
const history: {
  plan: Plan;
  cost: number;
  positions: [number, number][];
  removed?: City["cells"];
  fixed?: boolean;
}[] = [];
function publish(save = false, notice = "") {
  city = reconcile({ ...city, vhour: vis });
  const m = stats(city);
  if (utilities(city).flood && speed > 1) {
    speed = 1;
    target = 0;
  }
  if (city.guide && stage(city, m) === r.tutorialEnd) {
    city.guide = false;
    speed = time.normal;
    notice = "complete";
  }
  if (target && city.cash >= target) {
    target = 0;
    speed = time.normal;
    notice = "ready";
  }
  if (
    speed > 1 &&
    city.mode !== r.free &&
    m.net < 0 &&
    city.cash + m.net * r.warningDays < 0
  ) {
    speed = 1;
    target = 0;
    notice = "risk";
  }
  self.postMessage({ city, speed, save, notice, undo: history.length, target });
}
self.onmessage = ({ data: d }) => {
  if (d.init && valid(d.init)) {
    city = d.init;
    vis = city.vhour ?? city.hour;
    speed = city.guide ? r.maxSpeed : time.normal;
    publish(true);
    return;
  }
  if (!city) return;
  let notice = "";
  if (typeof d === "number" && time.speeds.includes(d)) {
    speed = d;
    target = 0;
  }
  if (d.plan) {
    const plan = d.plan as Plan,
      q = quote(city, plan),
      next = build(city, plan);
    if (!next) {
      publish(false, q.error || "poor");
      return;
    }
    history.push({
      plan: { ...plan },
      cost: q.cost,
      positions: q.positions,
      ...("previous" in q ? { removed: q.previous, fixed: city.fixed } : {}),
    });
    if (history.length > r.undo) history.shift();
    city = next;
    notice = plan.tool === "demolish" ? "removed" : "built";
    target = 0;
  }
  if (d.undo) {
    const entry = history.pop();
    if (entry) {
      if (entry.removed) {
        city = restore(city, entry.removed, entry.fixed ?? city.fixed);
        notice = "restored";
      } else {
        const { plan, cost, positions } = entry;
        for (const [x, z] of positions) {
          const k = key(x, z);
          if (overlay(plan.tool))
            city.cells[k].mods = city.cells[k].mods?.filter(
              (k) => k !== plan.tool,
            );
          else if (plan.tool === "signal") delete city.cells[k].signal;
          else delete city.cells[k];
        }
        if (plan.tool === "water") city.water = false;
        city.cash += cost;
        city = step(city, 0);
        notice = "refunded";
      }
    }
  }
  if (Array.isArray(d.junction)) {
    const [x, z, patch] = d.junction,
      id = key(x, z),
      c = city.cells[id];
    if (c?.signal && patch && typeof patch === "object") {
      const next = { ...c };
      if ("duty" in patch) next.duty = !!patch.duty;
      if ("green" in patch) {
        if (patch.green === null) delete next.green;
        else if (Number.isFinite(patch.green))
          next.green = Math.round(
            Math.max(
              traffic.greenMin,
              Math.min(traffic.greenMax, patch.green),
            ),
          );
      }
      city = { ...city, cells: { ...city.cells, [id]: next } };
    }
  }
  if (Array.isArray(d.borrow)) {
    const m = stats(city),
      next = borrow(city, d.borrow[0], +d.borrow[1], {
        revenue: m.income + m.business + m.fares + m.rent,
        cost: m.upkeep + m.interest,
        mood: m.mood,
      });
    if (typeof next === "string") notice = next === "lockedLevel" ? next : next === "limit" ? next : "invalid";
    else {
      city = next;
      notice = "borrowed";
    }
  }
  if (d.term === "accept" || d.term === "retry" || d.term === "sandbox") {
    city = settle(city, d.term);
    notice = "termSet";
  }
  if (d.investProducts === true) {
    const cost = investCost(city.products?.invest);
    if (cost === undefined) notice = "invalid";
    else if (city.mode !== r.free && city.cash < cost) notice = "poor";
    else {
      city = { ...city, cash: city.mode === r.free ? city.cash : city.cash - cost, products: { ...city.products, invest: (city.products?.invest ?? 0) + 1 } };
      notice = "productsUp";
    }
  }
  if (d.openmap === true) {
    city = openMap(city);
    notice = "mapOpened";
  }
  if (typeof d.buyland === "number") {
    const next = buyLand(city, d.buyland);
    if (typeof next === "string") notice = next === "poor" ? "poor" : "invalid";
    else {
      city = next;
      notice = "landBought";
    }
  }
  if (typeof d.repay === "number") {
    const next = repay(city, d.repay);
    if (typeof next === "string") notice = next === "poor" ? "poor" : "invalid";
    else {
      city = next;
      notice = "repaid";
    }
  }
  if (Array.isArray(d.budget)) {
    const [dept, pct] = d.budget;
    if (finance.budget.depts.includes(dept) && Number.isFinite(pct))
      city = {
        ...city,
        budget: {
          ...(city.budget ?? {}),
          [dept]: Math.round(Math.max(finance.budget.min, Math.min(finance.budget.max, pct))),
        },
      };
  }
  if (Array.isArray(d.rent)) {
    const [x, z, pct] = d.rent,
      id = key(x, z),
      c = city.cells[id];
    if (c && finance.rentals[c.kind] && Number.isFinite(pct))
      city = {
        ...city,
        cells: {
          ...city.cells,
          [id]: { ...c, rent: Math.round(Math.max(finance.rentMin, Math.min(finance.rentMax, pct))) },
        },
      };
  }
  if (typeof d.renovate === "string") city = renovate(city, d.renovate);
  if (typeof d.billboards === "boolean") city = { ...city, billboards: d.billboards };
  if (d.ppp && !city.ppp && city.level >= 4) {
    const plan = trafficPlan(city);
    city = { ...city, ppp: true, cash: city.cash + (city.mode === cityRules.free ? 0 : tolls(plan) * r.days * tradeCfg.ppp.years) };
  }
  if (d.deal && !(city.deal && city.deal > city.hour) && city.level >= 4 && (city.cash >= tradeCfg.dealCost || city.mode === r.free))
    city = { ...city, deal: city.hour + tradeCfg.dealYears * r.days * time.day, cash: city.mode === r.free ? city.cash : city.cash - tradeCfg.dealCost };
  if (d.beachFest && city.hour >= (city.beachFest ?? 0) && Object.values(city.cells).some((c) => c.kind === "beach") && (city.cash >= tourismCfg.beach.fest.cost || city.mode === r.free))
    city = { ...city, beachFest: city.hour + tourismCfg.beach.fest.days * time.day, cash: city.mode === r.free ? city.cash : city.cash - tourismCfg.beach.fest.cost };
  if (typeof d.green === "boolean") city = { ...city, greenBelt: d.green };
  if (d.law && !city.law && city.level >= finance.law.level) {
    if (city.cash >= finance.law.cost || city.mode === r.free) {
      city = { ...city, law: true, hotel: 0, cash: city.mode === r.free ? city.cash : city.cash - finance.law.cost };
      notice = "lawPassed";
    } else notice = "poor";
  }
  if (typeof d.hotel === "number" && city.law && Number.isFinite(d.hotel))
    city = { ...city, hotel: Math.max(0, Math.min(finance.law.max, d.hotel)) };
  if (Array.isArray(d.policy)) {
    const [name, on] = d.policy,
      now = city.policies ?? [];
    if (Object.hasOwn(traffic.policies, name))
      city = {
        ...city,
        policies: on ? [...new Set([...now, name])] : now.filter((p) => p !== name),
      };
  }
  if (typeof d.fare === "number" && Number.isFinite(d.fare))
    city = {
      ...city,
      fare: Math.round(Math.max(traffic.fare.min, Math.min(traffic.fare.max, d.fare))),
    };
  if (d.skip) {
    city.guide = false;
    speed = time.normal;
  }
  if (d.fix) {
    city.fixed = true;
    const [x, z] = r.starts[city.start],
      street = city.cells[key(x, z)];
    if (street) street.mods = [...new Set([...(street.mods || []), "lamp"])];
  }
  if (["powerOff", "waterOff", "storm"].includes(d.toggle)) {
    const k = d.toggle as "powerOff" | "waterOff" | "storm",
      u = state(city);
    city.civic = { ...u, [k]: !u[k] };
  }
  if (d.repair) {
    const next = repair(city, d.repair);
    notice = next === city ? "poor" : "resolved";
    city = next;
  }
  if (typeof d.prep === "string" && Object.hasOwn(eventsCfg.kinds, d.prep) && !city.prep?.includes(d.prep)) {
    const price = city.mode === cityRules.free ? 0 : eventsCfg.kinds[d.prep].prep;
    if (city.cash >= price) city = { ...city, cash: city.cash - price, prep: [...(city.prep ?? []), d.prep] };
    else notice = "poor";
  }
  if (d.rate) {
    const [type, i, n] = d.rate;
    const values = type === "land" ? city.land : city.rates;
    if (Number.isFinite(n) && i in values)
      values[i] = Math.max(
        0,
        Math.min(type === "land" ? r.landMax[i] : r.taxCap, n),
      );
  }
  if (d.fast) {
    if (stats(city).net <= 0) notice = "loss";
    else {
      target = d.fast;
      speed = r.maxSpeed;
    }
  }
  publish(true, notice);
};
setInterval(() => {
  if (!city || !speed) return;
  elapsed += (speed * time.tickMs) / time.second;
  vis = visualAdvance(vis, speed);
  if (elapsed >= 0.5) {
    const day = Math.floor(city.hour / time.day),
      level = city.level,
      loans = city.loans,
      old = city;
    let emergency = false;
    city = step(city, 0.5);
    elapsed -= 0.5;
    if (city.alertDay !== old.alertDay && city.alertDay !== undefined && speed > time.normal) {
      speed = time.normal;
      target = 0;
      emergency = true;
    }
    if (
      day !== Math.floor(city.hour / time.day) ||
      level !== city.level ||
      utilities(old).solar !== utilities(city).solar ||
      Object.values(state(city).relief).some(
        (end) => old.hour < end && city.hour >= end,
      ) ||
      emergency ||
      Object.entries(city.cells).some(([k, c]) => old.cells[k].tier !== c.tier)
    )
      publish(
        day !== Math.floor(city.hour / time.day) || level !== city.level,
        emergency
          ? "emergency"
          : level !== city.level
          ? city.level === 3
            ? "districtLevel"
            : "level"
          : loans !== city.loans
            ? "loan"
            : climate(old.hour).quarter !== climate(city.hour).quarter &&
                climate(old.hour).rate !== climate(city.hour).rate
              ? climate(city.hour).rate > climate(old.hour).rate
                ? "ratesUp"
                : "ratesDown"
              : JSON.stringify(old.budget) !== JSON.stringify(city.budget)
                ? "council"
                : "",
      );
  }
  self.postMessage({ hour: city.hour + elapsed, vhour: vis });
}, time.tickMs);
