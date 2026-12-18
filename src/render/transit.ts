import * as T from "three";
import { visual, world, time } from "../config/balance";
import type { City, Point } from "../sim/city";
import { lines } from "../sim/rail";
import { river } from "../sim/land";

// Trains shuttling along the elevated rail and boats running the river. Both follow the visual
// clock, so they stop when the game is paused. One instanced box mesh draws everything.
const v = visual.transit,
  deckY = 1.4,
  liveries = ["#2f8fd0", "#3aa655", "#e0a21a", "#b0439a"],
  canopies = ["#d9362b", "#1f8f6e", "#f0b429", "#2f6fb5", "#e07a1f"];
type Train = { path: Point[]; offset: number; tone: string };
export function transit(scene: T.Scene) {
  const cap = v.maxTrains * v.cars * 3 + v.boats[2] * 7,
    mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), cap),
    m = new T.Matrix4(),
    pos = new T.Vector3(),
    size = new T.Vector3(),
    quat = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    colour = new T.Color();
  mesh.castShadow = true;
  mesh.count = 0;
  mesh.frustumCulled = false;
  scene.add(mesh);
  let trains: Train[] = [],
    stamp = "";
  // A box at a point on the ground plan, lifted to `y`, turned to `angle`, shifted in its own
  // frame by `side` (across) and `along`.
  function box(x: number, y: number, z: number, angle: number, side: number, along: number, w: number, h: number, l: number, tone: string) {
    if (mesh.count >= cap) return;
    const s = Math.sin(angle),
      c = Math.cos(angle);
    pos.set(x + c * side + s * along, y, z - s * side + c * along);
    quat.setFromAxisAngle(up, angle);
    mesh.setColorAt(mesh.count, colour.set(tone));
    mesh.setMatrixAt(mesh.count++, m.compose(pos, quat, size.set(w, h, l)));
  }
  // Position and heading at distance `p` (in tiles) along a route.
  function along(path: Point[], p: number): [number, number, number] {
    const q = Math.max(0, Math.min(path.length - 1.0001, p)),
      i = Math.floor(q),
      f = q - i,
      [ax, az] = path[i],
      [bx, bz] = path[i + 1];
    return [ax + 0.5 + (bx - ax) * f, az + 0.5 + (bz - az) * f, Math.atan2(bx - ax, bz - az)];
  }
  return {
    set(s: City) {
      const hash = Object.values(s.cells)
        .filter((c) => c.kind === "track" || c.kind === "skystation" || c.kind === "monorail" || c.kind === "subway")
        .map((c) => c.x + ":" + c.z + c.kind)
        .join("|");
      if (hash === stamp) return;
      stamp = hash;
      trains = [];
      for (const [n, line] of lines(s).entries())
        for (let i = 0; i < line.trains && trains.length < v.maxTrains; i++)
          trains.push({ path: line.path, offset: (i / line.trains) * 2 * (line.path.length - 1), tone: liveries[n % liveries.length] });
    },
    frame(vhour: number, quality: number, saver: boolean) {
      mesh.count = 0;
      const h = vhour % time.day,
        night = h < 6 || h >= 18.5;
      for (const t of trains) {
        // Ping-pong between the two ends of the route.
        const span = t.path.length - 1,
          lap = (vhour * v.trainSpeed + t.offset) % (2 * span),
          forward = lap < span,
          head = forward ? lap : 2 * span - lap;
        for (let car = 0; car < v.cars; car++) {
          const p = head + (forward ? -1 : 1) * car * v.carGap;
          if (p < 0 || p > span) continue;
          const [x, z, a] = along(t.path, p);
          box(x, deckY + 0.24, z, a, 0, 0, 0.2, 0.16, 0.43, "#eef1f3");
          box(x, deckY + 0.26, z, a, 0, 0, 0.205, 0.06, 0.37, night ? "#ffe2a0" : "#26333d");
          box(x, deckY + 0.19, z, a, 0, 0, 0.207, 0.03, 0.435, t.tone);
        }
      }
      // Boats: long-tail boats with striped canopies and, every third one, a longer express boat.
      const boats = Math.ceil(v.boats[quality] * (saver ? 0.5 : 1)),
        reach = v.riverTo - v.riverFrom;
      for (let i = 0; i < boats; i++) {
        const down = i % 2 === 0,
          speed = v.boatSpeed[0] + ((i * 37) % 10) / 10 * (v.boatSpeed[1] - v.boatSpeed[0]),
          run = (((vhour * speed + i * 53.7) % reach) + reach) % reach,
          z = down ? v.riverFrom + run : v.riverTo - run,
          lane = (down ? 1 : -1) * (v.lane * (0.45 + ((i * 13) % 7) / 12)),
          x = river(z) + lane,
          slope = river(z + 0.5) - river(z - 0.5),
          a = Math.atan2(slope, 1) + (down ? 0 : Math.PI),
          express = i % 3 === 2;
        if (Math.abs(x) > world.size / 2) continue;
        if (express) {
          box(x, 0.24, z, a, 0, 0, 0.5, 0.3, 2.4, "#f3efe4");
          box(x, 0.3, z, a, 0, 0, 0.51, 0.07, 2.42, "#e8590c");
          box(x, 0.5, z, a, 0, -0.15, 0.46, 0.05, 1.7, "#f6f2e6");
          box(x, 0.43, z, a, 0, -0.15, 0.42, 0.1, 1.6, night ? "#ffe2a0" : "#33424d");
        } else {
          box(x, 0.2, z, a, 0, 0, 0.3, 0.2, 1.9, "#6d3f24");
          box(x, 0.24, z, a, 0, 1.05, 0.16, 0.2, 0.4, "#6d3f24");
          box(x, 0.42, z, a, 0, -0.1, 0.34, 0.04, 1.0, canopies[i % canopies.length]);
          // The long tail: engine block and propeller shaft trailing behind.
          box(x, 0.36, z, a, 0, -0.95, 0.12, 0.14, 0.18, "#3c4248");
          box(x, 0.26, z, a, 0, -1.5, 0.03, 0.03, 1.0, "#9aa1a6");
        }
        // Wake.
        box(x, 0.125, z, a, 0, express ? -1.9 : -1.6, express ? 0.42 : 0.24, 0.01, 1.3, "#d8eef2");
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}
