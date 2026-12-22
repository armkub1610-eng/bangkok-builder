import * as T from "three";
import { visual, world, time } from "../config/balance";
import type { City, Point } from "../sim/city";
import { lines } from "../sim/rail";
import { river } from "../sim/land";
import { kitMaterial, vehicle } from "./kit";

// Trains shuttling along the elevated rail and boats running the river. Both follow the visual
// clock, so they stop when the game is paused. One instanced mesh draws each look.
const v = visual.transit,
  deckY = 1.4;
type Train = { path: Point[]; offset: number; tone: number };
const lookNames = ["train0", "train1", "train2", "train3", "long0", "long1", "long2", "express"];
export function transit(scene: T.Scene) {
  const { material, night: glow } = kitMaterial(),
    cap = Math.max(v.maxTrains * v.cars, v.boats[2]),
    wakes = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial({ color: "#d8eef2" }), v.boats[2]),
    meshes = Object.fromEntries(
      lookNames.map((name) => {
        const mesh = new T.InstancedMesh(vehicle(name), material, cap);
        mesh.castShadow = true;
        return [name, mesh];
      }),
    ) as Record<string, T.InstancedMesh>,
    all = [...Object.values(meshes), wakes],
    m = new T.Matrix4(),
    pos = new T.Vector3(),
    size = new T.Vector3(1, 1, 1),
    quat = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0);
  for (const mesh of all) {
    mesh.count = 0;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  let trains: Train[] = [],
    stamp = "";
  function put(mesh: T.InstancedMesh, x: number, y: number, z: number, angle: number) {
    if (mesh.count >= mesh.instanceMatrix.count) return;
    mesh.setMatrixAt(mesh.count++, m.compose(pos.set(x, y, z), quat.setFromAxisAngle(up, angle), size));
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
          trains.push({ path: line.path, offset: (i / line.trains) * 2 * (line.path.length - 1), tone: n % 4 });
    },
    frame(vhour: number, quality: number, saver: boolean) {
      for (const mesh of all) mesh.count = 0;
      const h = vhour % time.day,
        night = h < 6 || h >= 18.5;
      glow.value = night ? 1 : 0;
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
          put(meshes["train" + t.tone], x, deckY, z, a);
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
        put(express ? meshes.express : meshes["long" + (i % 3 === 0 ? (i / 3) % 3 : i % 3)], x, 0.11, z, a);
        // Wake.
        const back = express ? -1.9 : -1.6;
        size.set(express ? 0.42 : 0.24, 0.01, 1.3);
        put(wakes, x + Math.sin(a) * back, 0.125, z + Math.cos(a) * back, a);
        size.set(1, 1, 1);
      }
      for (const mesh of all) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
