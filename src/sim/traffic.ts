import { freightPersons } from "./trade";
import { trade as tradeCfg, traffic as k, services as b, cityRules as r, time } from "../config/balance";
import { around, key, type Cell, type City, type Point } from "./city";
import { frontage, headcount, isStreet } from "./services";

export type Mode = "car" | "bus" | "win" | "boat";
export type Trip = {
  path: Point[];
  persons: number;
  free: number;
  walk?: number;
  win: boolean;
  boat?: number;
  toll: boolean;
  veh: number;
  freight?: boolean;
  share: Record<Mode, number>;
};
export type Loads = Map<string, [number, number]>;
export type Plan = {
  trips: Trip[];
  loads: Loads;
  shares: Record<Mode, number>;
  persons: number;
};
export type Cong = {
  x: number;
  z: number;
  flow: number;
  ratio: number;
  junction: boolean;
  signal: boolean;
  duty: boolean;
  green: number;
  accidents: number;
};

// Lane policies change usable road capacity on through roads only.
const lanes = (s: City, c: Cell) =>
  c.kind === "soi" || c.kind === "expressway"
    ? 1
    : (s.policies ?? []).reduce((m, p) => m * (k.policies[p]?.road ?? 1), 1);
const cap = (c: Cell) =>
  k.capacity[c.kind as keyof typeof k.capacity] ?? k.capacity.soi;
export const isJunction = (s: City, c: Cell) =>
  around(c.x, c.z).filter(([x, z]) => isStreet(s.cells[key(x, z)])).length >= 3;
export const isRush = (hour: number) => {
  const h = hour % time.day;
  return r.rush.some(([a, e]) => h >= a && h < e);
};
// Hourly demand profile as a share of the peak hour. Linear between listed hours.
export function profile(hour: number, flex = false) {
  const h = ((hour % time.day) + time.day) % time.day;
  const v = base(h);
  return !flex ? v : v >= 0.9 ? v * k.policies.flex.peak! : v >= 0.3 ? Math.min(1, v * k.policies.flex.lift!) : v;
}
function base(h: number) {
  const p = k.profile;
  for (let i = 1; i < p.length; i++)
    if (h <= p[i][0]) {
      const [h0, v0] = p[i - 1],
        [h1, v1] = p[i];
      return v0 + ((v1 - v0) * (h - h0)) / Math.max(1e-9, h1 - h0);
    }
  return p[p.length - 1][1];
}
export const delay = (ratio: number) =>
  1 + k.delay.a * Math.pow(Math.min(ratio, 3), k.delay.b);
export const colorOf = (ratio: number) =>
  k.colors.find(([limit]) => ratio < limit)![1];

// Mode choice by door-to-door minutes plus money converted at the value of time.
export function modeShares(
  free: number,
  slow: number,
  busWalk: number | undefined,
  win: boolean,
  fare: number = k.fare.start,
  extra: { lane?: boolean; boat?: number; toll?: boolean } = {},
): Record<Mode, number> {
  const m = k.mode,
    cost: Partial<Record<Mode, number>> = {};
  cost.car =
    free * slow +
    m.parking +
    (m.carFuel * free + (extra.toll ? k.toll : 0)) / m.valueOfTime;
  if (extra.boat !== undefined)
    cost.boat = extra.boat + k.boat.fare / m.valueOfTime;
  if (busWalk !== undefined)
    cost.bus =
      busWalk * m.walkMin +
      m.wait.bus +
      free * m.busSlow * (extra.lane ? 1 : slow) +
      fare / m.valueOfTime;
  if (win && free <= m.winMaxTiles)
    cost.win =
      m.wait.win + free * m.winFast * Math.sqrt(slow) + m.fare.win / m.valueOfTime;
  const out: Record<Mode, number> = { car: 0, bus: 0, win: 0, boat: 0 };
  let total = 0;
  for (const [mode, v] of Object.entries(cost)) {
    const w = Math.exp(-(v as number) / m.spread);
    out[mode as Mode] = w;
    total += w;
  }
  for (const mode of Object.keys(out) as Mode[]) out[mode] /= total;
  return out;
}
const vehicles = (persons: number, sh: Record<Mode, number>) =>
  persons *
  (sh.car / k.occupancy +
    sh.win * k.winUnit +
    (sh.bus / k.busLoad) * k.busUnit);

class Heap {
  a: [number, string][] = [];
  push(v: [number, string]) {
    const a = this.a;
    a.push(v);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p][0] <= a[i][0]) break;
      [a[p], a[i]] = [a[i], a[p]];
      i = p;
    }
  }
  pop() {
    const a = this.a,
      top = a[0],
      last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1,
          rr = l + 1;
        let m = i;
        if (l < a.length && a[l][0] < a[m][0]) m = l;
        if (rr < a.length && a[rr][0] < a[m][0]) m = rr;
        if (m === i) break;
        [a[m], a[i]] = [a[i], a[m]];
        i = m;
      }
    }
    return top;
  }
  get size() {
    return this.a.length;
  }
}
const minutes = (c: Cell) => b.minutes[c.kind as keyof typeof b.minutes];

// Nearest destination streets by travel time. Returns paths including both ends.
function nearest(s: City, from: string, dests: Set<string>, count: number) {
  const start = s.cells[from],
    dist = new Map<string, number>([[from, minutes(start)]]),
    parent = new Map<string, string>(),
    done = new Set<string>(),
    heap = new Heap(),
    found: { path: Point[]; free: number }[] = [];
  heap.push([minutes(start), from]);
  while (heap.size && found.length < count) {
    const [d, id] = heap.pop(),
      c = s.cells[id];
    if (done.has(id)) continue;
    done.add(id);
    if (dests.has(id)) {
      const path: Point[] = [];
      for (let at: string | undefined = id; at; at = parent.get(at))
        path.push([s.cells[at].x, s.cells[at].z]);
      found.push({ path: path.reverse(), free: d });
    }
    for (const [x, z] of around(c.x, c.z)) {
      const nid = key(x, z),
        n = s.cells[nid];
      if (!isStreet(n) || done.has(nid)) continue;
      const nd = d + minutes(n);
      if (nd < (dist.get(nid) ?? Infinity)) {
        dist.set(nid, nd);
        parent.set(nid, id);
        heap.push([nd, nid]);
      }
    }
  }
  return found;
}
const axisOf = (path: Point[], i: number) => {
  const [a, c] = i > 0 ? [path[i - 1], path[i]] : [path[0], path[1] ?? path[0]];
  return a[0] === c[0] && a[1] !== c[1] ? 1 : 0;
};
function loadsOf(trips: Trip[]): Loads {
  const loads: Loads = new Map();
  for (const t of trips)
    t.path.forEach(([x, z], i) => {
      const id = key(x, z),
        l = loads.get(id) ?? [0, 0];
      l[axisOf(t.path, i)] += t.veh;
      loads.set(id, l);
    });
  return loads;
}

// Capacity and load for each loaded street tile at one moment. A junction without a
// signal loses capacity in proportion to the cross traffic. A signal splits green
// time (manual share or automatic by demand) and a duty officer boosts it in rush hour.
export function evaluate(s: City, loads: Loads, hour: number, storm = false) {
  const flex = !!s.policies?.includes("flex"),
    f = profile(hour, flex),
    rush = isRush(hour),
    rain = storm ? k.rain : 1,
    out = new Map<string, Cong>();
  for (const [id, [lx, lz]] of loads) {
    const c = s.cells[id];
    if (!c) continue;
    const fx = lx * f,
      fz = lz * f,
      base = cap(c) * rain * lanes(s, c),
      junction = isJunction(s, c);
    let cx = base,
      cz = base,
      green = k.greenAuto;
    if (junction && c.signal) {
      const total = fx + fz,
        g =
          c.green !== undefined
            ? c.green / 100
            : total
              ? Math.min(0.75, Math.max(0.25, fx / total))
              : 0.5,
        eff = k.signalEfficiency * (c.duty && rush ? k.police : 1);
      green = Math.round(g * 100);
      cx = (base * eff * g) / 0.5;
      cz = (base * eff * (1 - g)) / 0.5;
    } else if (junction) {
      const hit = (cross: number) =>
        base *
        (k.unsignalled +
          (1 - k.unsignalled) * (1 - Math.min(1, cross / (base * k.conflict))));
      cx = hit(fz);
      cz = hit(fx);
    }
    const ratio = Math.max(fx / cx, fz / cz),
      flow = fx + fz;
    out.set(id, {
      x: c.x,
      z: c.z,
      flow,
      ratio,
      junction,
      signal: !!c.signal,
      duty: !!c.duty,
      green,
      accidents: junction
        ? flow *
          k.accident.base *
          (c.signal ? k.accident.signal : 1) *
          (1 + Math.max(0, ratio - k.accident.free))
        : 0,
    });
  }
  return out;
}

// Door-to-door minutes by river express between the nearest piers, or undefined.
function boatTime(piers: Point[], from: Point, to: Point) {
  const m = k.mode,
    nearest = (p: Point) =>
      piers
        .map((q) => ({ q, d: Math.abs(q[0] - p[0]) + Math.abs(q[1] - p[1]) }))
        .sort((a, b) => a.d - b.d)[0];
  if (piers.length < 2) return undefined;
  const a = nearest(from),
    b = nearest(to);
  if (a.d > k.boat.range || b.d > k.boat.range || (a.q[0] === b.q[0] && a.q[1] === b.q[1]))
    return undefined;
  const ride = Math.abs(a.q[0] - b.q[0]) + Math.abs(a.q[1] - b.q[1]);
  return (a.d + b.d) * m.walkMin + k.boat.wait + ride * k.boat.perTile;
}
let memo: { sig: string; plan: Plan } | undefined;
export function signature(s: City) {
  let sig = s.start + ":" + (s.fare ?? k.fare.start) + ":" + (s.policies ?? []).join() + ":";
  for (const [id, c] of Object.entries(s.cells))
    if (isStreet(c) || headcount(c) || c.kind === "shop" || c.kind === "win" || c.kind === "busstop" || c.kind === "depot" || c.kind === "pier" || c.kind === "riverport" || tradeCfg.producers[c.kind])
      sig += id + c.kind + c.tier + ";";
  return sig;
}
export function plan(s: City): Plan {
  const sig = signature(s);
  if (memo?.sig === sig) return memo.plan;
  const origins = new Map<string, number>(),
    dests = new Set<string>(),
    stops: Point[] = [],
    stands: Point[] = [],
    piers: Point[] = [];
  let depots = 0;
  const street = (c: Cell) =>
    frontage(s, c)
      .map((n) => key(n.x, n.z))
      .sort()[0];
  for (const c of Object.values(s.cells)) {
    if (c.kind === "win") stands.push([c.x, c.z]);
    if (c.kind === "depot") depots++;
    if (c.kind === "pier") piers.push([c.x, c.z]);
    if (c.kind === "busstop") stops.push([c.x, c.z]);
    const shop = (c.kind === "shop" && c.tier) || (c.kind === "home" && c.tier === 3);
    const n = headcount(c);
    if (!shop && !n) continue;
    const id = street(c);
    if (!id) continue;
    if (shop) dests.add(id);
    if (n) origins.set(id, (origins.get(id) ?? 0) + n);
  }
  const near = (list: Point[], [x, z]: Point) =>
    list.reduce((m, [a, c]) => Math.min(m, Math.abs(a - x) + Math.abs(c - z)), Infinity);
  const lane = !!s.policies?.includes("busLane"),
    trips: Trip[] = [];
  for (const [id, persons] of origins) {
    const here = s.cells[id],
      found = nearest(s, id, dests, k.destinations);
    for (const f of found) {
      const [ex, ez] = f.path[f.path.length - 1],
        walk = Math.max(near(stops, [here.x, here.z]), near(stops, [ex, ez])),
        n = persons * k.tripsPerPerson;
      trips.push({
        path: f.path,
        persons: n / found.length,
        free: f.free,
        walk: depots && walk <= k.mode.busRange ? walk : undefined,
        toll: f.path.some(([x, z]) => s.cells[key(x, z)].kind === "expressway"),
        boat: boatTime(piers, [here.x, here.z], [ex, ez]),
        win: near(stands, [here.x, here.z]) <= k.mode.winRange,
        veh: 0,
        share: { car: 1, bus: 0, win: 0, boat: 0 },
      });
    }
  }
  // Freight: every producer sends its units to the nearest shop street on real roads. A truck
  // ban at peak hours cuts the load. Trucks always drive, so their share is fixed.
  const banned = !!s.policies?.includes("truckBan"),
    boats = Object.values(s.cells).some((c) => c.kind === "riverport");
  for (const c of Object.values(s.cells)) {
    const spec = tradeCfg.producers[c.kind];
    if (!spec || c.kind === "techoffice") continue;
    const id = street(c);
    if (!id) continue;
    const found = nearest(s, id, dests, 1)[0];
    if (!found) continue;
    trips.push({
      path: found.path,
      persons: freightPersons(spec.yield, banned, boats && tradeCfg.freightBoat.items.includes(spec.item)) * k.occupancy,
      free: found.free,
      win: false,
      toll: false,
      freight: true,
      veh: 0,
      share: { car: 1, bus: 0, win: 0, boat: 0 },
    });
  }
  for (const t of trips) t.veh = vehicles(t.persons, t.share);
  // First pass assumes everyone drives; congestion then feeds the second choice.
  const jam = evaluate(s, loadsOf(trips), k.peakHour);
  for (const t of trips) {
    if (t.freight) continue;
    let slow = 0;
    for (const [x, z] of t.path) {
      const c = s.cells[key(x, z)];
      slow += minutes(c) * delay(jam.get(key(x, z))?.ratio ?? 0);
    }
    t.share = modeShares(t.free, Math.max(1, slow / t.free), t.walk, t.win, s.fare, {
      lane: lane,
      boat: t.boat,
      toll: t.toll,
    });
    t.veh = vehicles(t.persons, t.share);
  }
  const shares: Record<Mode, number> = { car: 0, bus: 0, win: 0, boat: 0 };
  let persons = 0;
  for (const t of trips) {
    if (t.freight) continue;
    persons += t.persons;
    for (const m of Object.keys(shares) as Mode[]) shares[m] += t.share[m] * t.persons;
  }
  for (const m of Object.keys(shares) as Mode[])
    shares[m] = persons ? shares[m] / persons : 0;
  const out = { trips, loads: loadsOf(trips), shares, persons };
  memo = { sig, plan: out };
  return out;
}

export function summary(s: City, p: Plan, hour: number, storm = false) {
  const jam = evaluate(s, p.loads, hour, storm);
  let weight = 0,
    free = 0,
    slow = 0,
    red = 0;
  for (const t of p.trips) {
    let d = 0;
    for (const [x, z] of t.path)
      d += minutes(s.cells[key(x, z)]) * delay(jam.get(key(x, z))?.ratio ?? 0);
    weight += t.persons;
    free += t.free * t.persons;
    slow += d * t.persons;
  }
  for (const c of jam.values()) if (c.ratio >= 1) red++;
  const junctions = [...jam.values()]
    .filter((c) => c.junction)
    .sort((a, c) => c.ratio - a.ratio);
  return {
    jam,
    factor: profile(hour),
    rush: isRush(hour),
    free: weight ? free / weight : 0,
    minutes: weight ? slow / weight : 0,
    red,
    junctions,
    accidents: junctions.reduce((n, c) => n + c.accidents, 0),
    shares: p.shares,
  };
}

// Daily bus ticket income: peak-hour trips scaled by the hourly profile, round trips, times the fare.
export const dayFactor = () =>
  Array.from({ length: time.day }, (_, h) => profile(h + 0.5)).reduce((a, b) => a + b, 0);
export function fares(s: City, p: Plan) {
  let riders = 0;
  let boats = 0;
  for (const t of p.trips) {
    riders += t.persons * t.share.bus;
    boats += t.persons * t.share.boat;
  }
  return Math.round(
    dayFactor() * (riders * (s.fare ?? k.fare.start) + boats * k.boat.fare),
  );
}

// Daily expressway toll income from drivers whose route uses an expressway.
export function tolls(p: Plan) {
  let cars = 0;
  for (const t of p.trips) if (t.toll) cars += (t.persons * t.share.car) / k.occupancy;
  return Math.round(cars * dayFactor() * k.toll);
}
