import { restore } from "./demolition";
import { overlay, reconcile, repair, state, utilities } from "./services";
import { time, cityRules as r, traffic } from "../config/balance";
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
  city = reconcile(city);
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
  if (elapsed >= 0.5) {
    const day = Math.floor(city.hour / time.day),
      level = city.level,
      loans = city.loans,
      old = city;
    city = step(city, 0.5);
    elapsed -= 0.5;
    if (
      day !== Math.floor(city.hour / time.day) ||
      level !== city.level ||
      utilities(old).solar !== utilities(city).solar ||
      Object.values(state(city).relief).some(
        (end) => old.hour < end && city.hour >= end,
      ) ||
      Object.entries(city.cells).some(([k, c]) => old.cells[k].tier !== c.tier)
    )
      publish(
        day !== Math.floor(city.hour / time.day) || level !== city.level,
        level !== city.level
          ? city.level === 3
            ? "districtLevel"
            : "level"
          : loans !== city.loans
            ? "loan"
            : "",
      );
  }
  self.postMessage({ hour: city.hour + elapsed });
}, time.tickMs);
