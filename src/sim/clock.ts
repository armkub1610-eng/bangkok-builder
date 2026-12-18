import { time, cityRules as r } from "../config/balance";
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
const history: { plan: Plan; cost: number; positions: [number, number][] }[] =
  [];
function publish(save = false, notice = "") {
  const m = stats(city);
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
    history.push({ plan: { ...plan }, cost: q.cost, positions: q.positions });
    if (history.length > r.undo) history.shift();
    city = next;
    notice = "built";
    target = 0;
  }
  if (d.undo) {
    const entry = history.pop();
    if (entry) {
      const { plan, cost, positions } = entry;
      for (const [x, z] of positions) {
        const k = key(x, z);
        if (plan.tool === "signal") delete city.cells[k].signal;
        else delete city.cells[k];
      }
      if (plan.tool === "water") city.water = false;
      city.cash += cost;
      city = step(city, 0);
      notice = "refunded";
    }
  }
  if (d.skip) {
    city.guide = false;
    speed = time.normal;
  }
  if (d.fix) city.fixed = true;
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
      Object.entries(city.cells).some(([k, c]) => old.cells[k].tier !== c.tier)
    )
      publish(
        day !== Math.floor(city.hour / time.day) || level !== city.level,
        level !== city.level ? "level" : loans !== city.loans ? "loan" : "",
      );
  }
  self.postMessage({ hour: city.hour + elapsed });
}, time.tickMs);
