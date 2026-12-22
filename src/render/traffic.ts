import { streetFleet, type Look } from "./vehicles";
import * as T from "three";
import { traffic as k, time, visual } from "../config/balance";
import { key, road, type Cell, type City, type Point } from "../sim/city";
import { evaluate, colorOf, profile, type Plan } from "../sim/traffic";
import {
  advance,
  fade,
  homebound,
  limit,
  mix,
  pick,
  target,
  type Kind,
} from "../sim/vehicles";

// Congestion tint on loaded road tiles plus animated vehicles. Every vehicle drives one real
// trip from the plan (home to shop or back), moves with the visual clock, slows in jams and is
// removed only when it arrives. New ones are spawned to match the demand curve and the cap of
// the quality preset, and far vehicles are drawn as dots to keep phones above 30 FPS.
const palette = ["#f4f1e8", "#4a5560", "#a33a2a", "#2f6fb5", "#8a8f96", "#e8e2cf"].map(
  (c) => new T.Color(c),
);
const taxis = ["#c9dd2f", "#e6458e"].map((c) => new T.Color(c));
const bike = new T.Color("#2b2f36"),
  truck = new T.Color("#f6f6f2"),
  tail = new T.Color("#ff2a1f"),
  busTone = new T.Color("#c9302c"),
  tukTone = new T.Color("#2a7bd6");
const dims: Record<Kind, [number, number, number]> = {
  car: [0.22, 0.13, 0.42],
  moto: [0.1, 0.13, 0.26],
  taxi: [0.22, 0.14, 0.42],
  tuk: [0.17, 0.2, 0.32],
  bus: [0.22, 0.17, 0.74],
  truck: [0.3, 0.3, 0.72],
};
type Agent = { path: Point[]; p: number; kind: Kind; seed: number };
const num = (x: number, z: number) => ((x + 512) << 10) | (z + 512);
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

export function trafficView(scene: T.Scene) {
  const street=streetFleet(scene,Math.max(...k.vehicles.caps));const box = new T.BoxGeometry();
  const tint = new T.InstancedMesh(
    box,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }),
    6000,
  );
  const body = new T.InstancedMesh(
    box,
    new T.MeshLambertMaterial(),
    Math.max(...k.vehicles.caps) + 16,
  );
  tint.count = body.count = 0;
  tint.frustumCulled = body.frustumCulled = true;
  tint.renderOrder = 2;
  scene.add(tint, body);
  const m = new T.Matrix4(),
    c = new T.Color(),
    pos = new T.Vector3(),
    quat = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    size = new T.Vector3();
  let paths: Cell[] = [],
    city: City | undefined,
    plan: Plan | undefined,
    storm = false,
    bucket = NaN,
    agents: Agent[] = [],
    weights: number[] = [],
    total = 0,
    persons = 0,
    seeded = false,
    quality = 1,
    saver = false,
    last: number | undefined,
    jam = new Map<number, number>();
  function rebuild(vhour: number) {
    if (!city || !plan) return;
    const cong = evaluate(city, plan.loads, vhour, storm);
    jam = new Map();
    tint.count = 0;
    for (const x of cong.values()) {
      jam.set(num(x.x, x.z), x.ratio);
      if (x.ratio >= 0.3 && tint.count < tint.instanceMatrix.count) {
        tint.setMatrixAt(
          tint.count,
          m.makeScale(1, 0.014, 1).setPosition(x.x + 0.5, 0.114, x.z + 0.5),
        );
        tint.setColorAt(tint.count++, c.set(colorOf(x.ratio)));
      }
    }
    tint.computeBoundingSphere();tint.instanceMatrix.needsUpdate = true;
    if (tint.instanceColor) tint.instanceColor.needsUpdate = true;
  }
  function spawn(vhour: number, progress: boolean, factor: number) {
    if (!plan || total <= 0) return;
    let at = Math.random() * total,
      i = 0;
    while (i < weights.length - 1 && (at -= weights[i]) >= 0) i++;
    let path = plan.trips[i].path;
    if (Math.random() < homebound(vhour)) path = [...path].reverse();
    const kind = pick(mix(factor), Math.random());
    agents.push({
      path,
      p: progress ? Math.random() * (path.length - 1) : 0,
      kind,
      seed: (Math.random() * 1e6) | 0,
    });
  }
  return {
    count:()=>agents.length,
    set(s: City, p: Plan, rain: boolean) {
      city = s;
      paths = Object.values(s.cells).filter((c) => c.kind === "main" || c.mods?.includes("walk"));
      plan = p;
      storm = rain;
      bucket = NaN;
      weights = p.trips.map((t) => (t.path.length > 1 ? t.persons : 0));
      total = weights.reduce((a, b) => a + b, 0);
      persons = p.persons / k.tripsPerPerson;
      if (!agents.length) seeded = false;
    },
    visible(on: boolean) {
      tint.visible = body.visible = on;
      street.visible(on);
    },
    // Battery saver halves the vehicle cap.
    saver(on: boolean) {
      saver = on;
    },
    quality(q: number) {
      quality = q;
    },
    // The visual clock (hours) decides demand and moves the vehicles; paused means no movement.
    frame(vhour: number, _dt: number, camera: T.Camera) {
      const detailed=quality>0&&!saver&&body.visible;street.begin();
      const dv = last === undefined ? 0 : clamp(vhour - last, 0, 0.5);
      last = vhour;
      const b = Math.floor((vhour % time.day) * 4);
      if (b !== bucket) {
        bucket = b;
        rebuild(vhour);
      }
      const flex = !!city?.policies?.includes("flex"),
        factor = profile(vhour, flex),
        want = target(persons, factor, limit(quality, saver));
      agents.length=Math.min(agents.length,limit(quality,saver));if (total > 0) {
        if (!seeded) {
          seeded = true;
          while (agents.length < want) spawn(vhour, true, factor);
        }
        for (let n = 0; n < 6 && agents.length < want; n++) spawn(vhour, false, factor);
      }
      const h = vhour % time.day,
        night = h < 6 || h >= 18.5;
      street.light(night ? 1 : 0);
      // Pedestrians stroll up and down the pavements near the camera.
      if (detailed)
        for (const c of paths) {
          if (camera.position.distanceTo(pos.set(c.x + 0.5, 0, c.z + 0.5)) > visual.detail) continue;
          const link = city && (road(city.cells[key(c.x + 1, c.z)]) || road(city.cells[key(c.x - 1, c.z)]));
          for (let j = 0; j < 3; j++) {
            const t = vhour * (9 + j * 3) + c.x * 1.7 + c.z * 2.3 + j * 2,
              u = 0.44 * Math.sin(t),
              ahead = Math.cos(t) > 0 ? Math.PI / 2 : -Math.PI / 2,
              side = j % 2 ? 0.45 : -0.42;
            street.put(("walker" + (Math.abs(c.x + c.z + j) % 4)) as Look, c.x + 0.5 + (link ? u : side), 0.13, c.z + 0.5 + (link ? side : u), link ? ahead : ahead - Math.PI / 2, 1);
          }
        }
      let i = 0;
      for (let a = agents.length - 1; a >= 0; a--) {
        const g = agents[a],
          cell = g.path[Math.min(g.path.length - 1, Math.floor(g.p))];
        g.p = advance(g.p, dv, g.kind, jam.get(num(cell[0], cell[1])) ?? 0);
        if (g.p >= g.path.length - 1) {
          agents[a] = agents[agents.length - 1];
          agents.pop();
        }
      }
      for (const g of agents) {
        if (i >= body.instanceMatrix.count) break;
        const at = Math.min(g.path.length - 2, Math.floor(g.p)),
          f = g.p - at,
          [ax, az] = g.path[at],
          [bx, bz] = g.path[at + 1],
          dx = bx - ax,
          dz = bz - az;
        pos.set(ax + 0.5 + dx * f - dz * 0.18, 0, az + 0.5 + dz * f + dx * 0.18);
        const [w, hgt, len] = dims[g.kind],
          far = camera.position.distanceTo(pos) > k.vehicles.dotDistance,
          grow = fade(g.p, g.path.length);
        if (detailed && !far) {
          const look: Look = g.kind === "taxi" ? (g.seed % 2 ? "taxiP" : "taxiY") : g.kind === "car" ? (("car" + (g.seed % 5)) as Look) : g.kind;
          if (street.put(look, pos.x, 0.1, pos.z, Math.atan2(dx, dz), grow)) continue;
        }
        size.set(far ? 0.3 : w, far ? 0.3 : hgt, far ? 0.3 : len).multiplyScalar(grow);
        pos.y = size.y / 2 + 0.1;
        quat.setFromAxisAngle(up, Math.atan2(dx, dz));
        body.setMatrixAt(i, m.compose(pos, quat, size));
        const ratio = jam.get(num(g.path[at][0], g.path[at][1])) ?? 0;
        body.setColorAt(
          i,
          night && ratio > 0.8
            ? tail
            : g.kind === "taxi"
              ? taxis[g.seed % taxis.length]
              : g.kind === "moto"
                ? bike
                : g.kind === "truck"
                  ? truck
                  : g.kind === "bus"
                    ? busTone
                    : g.kind === "tuk"
                      ? tukTone
                      : palette[g.seed % palette.length],
        );
        i++;
      }
      street.end();body.count = i;body.computeBoundingSphere();
      body.instanceMatrix.needsUpdate = true;
      if (body.instanceColor) body.instanceColor.needsUpdate = true;
    },
  };
}
