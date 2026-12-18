import * as T from "three";
import { traffic as k, time } from "../config/balance";
import type { City } from "../sim/city";
import { evaluate, colorOf, type Plan, type Cong } from "../sim/traffic";

// Congestion tint on each loaded road tile plus small moving cars. Density follows the
// hourly flow and speed follows congestion. At night jammed cars show red tail lights.
const palette = ["#f4f1e8", "#4a5560", "#c9dd2f", "#d94a8c", "#2f6fb5", "#a33a2a"].map(
  (c) => new T.Color(c),
);
const tail = new T.Color("#ff2a1f");
export function trafficView(scene: T.Scene) {
  const box = new T.BoxGeometry();
  const tint = new T.InstancedMesh(
    box,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }),
    6000,
  );
  const cars = new T.InstancedMesh(box, new T.MeshLambertMaterial(), 2600);
  tint.count = cars.count = 0;
  tint.frustumCulled = cars.frustumCulled = false;
  tint.renderOrder = 2;
  scene.add(tint, cars);
  const m = new T.Matrix4(),
    c = new T.Color();
  let city: City | undefined,
    plan: Plan | undefined,
    storm = false,
    bucket = NaN,
    jam = new Map<string, Cong>(),
    lanes: { x: number; z: number; axis: number; n: number; ratio: number; seed: number }[] = [],
    clock = 0,
    quiet = false;
  function rebuild(hour: number) {
    if (!city || !plan) return;
    jam = evaluate(city, plan.loads, hour, storm);
    tint.count = 0;
    lanes = [];
    for (const [id, cong] of jam) {
      if (cong.ratio >= 0.3 && tint.count < tint.instanceMatrix.count) {
        tint.setMatrixAt(
          tint.count,
          m.makeScale(1, 0.014, 1).setPosition(cong.x + 0.5, 0.114, cong.z + 0.5),
        );
        tint.setColorAt(tint.count++, c.set(colorOf(cong.ratio)));
      }
      const [lx, lz] = plan.loads.get(id)!,
        n = cong.flow < 10 ? 0 : Math.min(k.carsPerCell, 1 + Math.floor(cong.flow / k.carsFlow));
      if (n)
        lanes.push({
          x: cong.x,
          z: cong.z,
          axis: lx >= lz ? 0 : 1,
          n,
          ratio: cong.ratio,
          seed: Math.abs((cong.x * 73856093) ^ (cong.z * 19349663)),
        });
    }
    tint.instanceMatrix.needsUpdate = true;
    if (tint.instanceColor) tint.instanceColor.needsUpdate = true;
  }
  return {
    set(s: City, p: Plan, rain: boolean) {
      city = s;
      plan = p;
      storm = rain;
      bucket = NaN;
    },
    visible(on: boolean) {
      tint.visible = cars.visible = on;
    },
    // Fewer cars in battery-saver mode keeps phones at 30 FPS.
    saver(on: boolean) {
      quiet = on;
      bucket = NaN;
    },
    frame(hour: number, dt: number) {
      const b = Math.floor((hour % time.day) * 4);
      if (b !== bucket) {
        bucket = b;
        rebuild(hour);
      }
      clock += dt / 1000;
      const h = hour % time.day,
        night = h < 6 || h >= 18.5;
      let i = 0;
      for (const l of lanes) {
        const speed = 0.9 / (1 + Math.pow(Math.min(l.ratio, 3), 3) * 4),
          count = quiet ? Math.max(1, l.n >> 1) : l.n;
        for (let j = 0; j < count && i < cars.instanceMatrix.count; j++, i++) {
          const dir = j % 2 ? -1 : 1,
            phase = (((l.seed % 7) / 7 + j / count + dir * clock * speed) % 1 + 1) % 1,
            along = phase - 0.5,
            lane = dir * 0.2;
          cars.setMatrixAt(
            i,
            m
              .makeScale(l.axis ? 0.2 : 0.38, 0.13, l.axis ? 0.38 : 0.2)
              .setPosition(
                l.x + 0.5 + (l.axis ? lane : along),
                0.19,
                l.z + 0.5 + (l.axis ? along : lane),
              ),
          );
          cars.setColorAt(
            i,
            night && l.ratio > 0.8 ? tail : palette[(l.seed + j) % palette.length],
          );
        }
      }
      cars.count = i;
      cars.instanceMatrix.needsUpdate = true;
      if (cars.instanceColor) cars.instanceColor.needsUpdate = true;
    },
  };
}
