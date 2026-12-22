import * as T from "three";
import { visual } from "../../config/balance";
import { Kit } from "./builder";
import { clock, kitMaterial } from "./material";
import { fleet, models } from "./models";

// Places the city models. Each kind and variant is one instanced mesh with a detailed version
// near the camera and a plain one further away, so a big city stays light on phones.
export const hasModel = (kind: string) => kind in models;
const cache = new Map<string, T.BufferGeometry & { smoke?: [number, number, number][] }>();
function geometry(kind: string, v: number, rich: boolean) {
  const id = kind + ":" + v + ":" + rich;
  let g = cache.get(id);
  if (!g) {
    const k = new Kit(rich, v, kind.length + kind.charCodeAt(0) * 31 + kind.charCodeAt(1));
    models[kind].draw(k);
    g = k.build();
    g.smoke = k.smoke;
    cache.set(id, g);
  }
  return g;
}
type Item = { x: number; z: number; m: T.Matrix4; mark: boolean };
type Batch = { kind: string; v: number; items: Item[]; near?: T.InstancedMesh; far?: T.InstancedMesh };
// Geometry and material for the traffic, rail and river layers.
export function vehicle(name: string, rich = true) {
  const k = new Kit(rich, 0, name.length);
  fleet[name](k);
  return k.build();
}
export { kitMaterial } from "./material";
export function kit(scene: T.Scene) {
  const { material, night } = kitMaterial(),
    batches = new Map<string, Batch>(),
    proxy = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 1),
    red = new T.Color("#ff6a55"),
    white = new T.Color("#ffffff"),
    at = new T.Vector3(),
    seen = new T.Vector3(1e9, 0, 0),
    v = visual.kit,
    puffs = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshLambertMaterial({ color: "#e4e4e0", transparent: true, opacity: 0.4, depthWrite: false }), v.stacks * v.puffs),
    stacks: [number, number, number][] = [],
    m = new T.Matrix4();
  puffs.frustumCulled = false;
  puffs.count = 0;
  puffs.userData.skipBounds = true;
  scene.add(puffs);
  let proxies: { x: number; z: number; m: T.Matrix4 }[] = [], pickMesh = proxy, reach: number = v.near;
  function mesh(b: Batch, rich: boolean, need: number) {
    const slot = rich ? "near" : "far", old = b[slot];
    if (old && old.instanceMatrix.count >= need) return old;
    if (old) {
      scene.remove(old);
      old.dispose();
    }
    const made = new T.InstancedMesh(geometry(b.kind, b.v, rich), material, Math.max(4, Math.ceil(need * 1.5)));
    made.castShadow = made.receiveShadow = true;
    made.count = 0;
    scene.add(made);
    return (b[slot] = made);
  }
  // Sorts instances into the detailed and the plain mesh by distance.
  function sort(camera?: T.Camera) {
    for (const b of batches.values()) {
      const close: Item[] = [], rest: Item[] = [];
      for (const it of b.items) (camera && camera.position.distanceTo(at.set(it.x, 0, it.z)) > reach ? rest : close).push(it);
      for (const [rich, list] of [[true, close], [false, rest]] as const) {
        const slot = rich ? b.near : b.far;
        if (!list.length) {
          if (slot) slot.count = 0;
          continue;
        }
        const o = mesh(b, rich, list.length);
        o.count = list.length;
        list.forEach((it, i) => {
          o.setMatrixAt(i, it.m);
          o.setColorAt(i, it.mark ? red : white);
        });
        o.instanceMatrix.needsUpdate = true;
        o.instanceColor!.needsUpdate = true;
        o.computeBoundingSphere();
      }
    }
  }
  return {
    clear() {
      for (const b of batches.values()) b.items = [];
      proxies = [];
      stacks.length = 0;
    },
    place(kind: string, tile: [number, number], pick: number, turn = 0, tall = 1, x = tile[0] + 0.5, z = tile[1] + 0.5, solid = true) {
      const n = pick % models[kind].variants, id = kind + n;
      let b = batches.get(id);
      if (!b) batches.set(id, (b = { kind, v: n, items: [] }));
      const matrix = new T.Matrix4().makeRotationY(turn).scale(new T.Vector3(1, tall, 1)).setPosition(x, 0, z);
      b.items.push({ x: tile[0], z: tile[1], m: matrix, mark: false });
      const g = geometry(kind, n, false), h = Math.max(0.3, g.boundingBox!.max.y * tall);
      if (solid) proxies.push({ x: tile[0], z: tile[1], m: new T.Matrix4().makeScale(0.96, h, 0.96).setPosition(tile[0] + 0.5, h / 2, tile[1] + 0.5) });
      for (const s of g.smoke ?? []) if (stacks.length < v.stacks) stacks.push(at.set(...s).applyMatrix4(matrix).toArray() as [number, number, number]);
      return matrix;
    },
    flush() {
      if (proxies.length > pickMesh.instanceMatrix.count) pickMesh = new T.InstancedMesh(proxy.geometry, proxy.material, Math.ceil(proxies.length * 1.5));
      pickMesh.count = proxies.length;
      proxies.forEach((p, i) => pickMesh.setMatrixAt(i, p.m));
      pickMesh.computeBoundingSphere();
      seen.set(1e9, 0, 0);
      sort();
    },
    pick(ray: T.Raycaster): { tile: [number, number]; distance: number } | undefined {
      const hit = pickMesh.count ? ray.intersectObject(pickMesh, false)[0] : undefined;
      if (hit?.instanceId === undefined) return;
      const p = proxies[hit.instanceId];
      return { tile: [p.x, p.z], distance: hit.distance };
    },
    mark(points: readonly (readonly [number, number])[]) {
      const set = new Set(points.map(([x, z]) => x + "," + z));
      let changed = false;
      for (const b of batches.values())
        for (const it of b.items) {
          const on = set.has(it.x + "," + it.z);
          if (on !== it.mark) {
            it.mark = on;
            changed = true;
          }
        }
      if (changed) seen.set(1e9, 0, 0);
    },
    frame(day: number, camera?: T.Camera, near = true) {
      const t = performance.now() / 1000;
      clock.value = t;
      night.value = Math.min(1, (1 - day) * 1.15);
      const want = near ? v.near : v.nearLow;
      if (camera && (want !== reach || camera.position.distanceTo(seen) > v.step)) {
        reach = want;
        seen.copy(camera.position);
        sort(camera);
      }
      let i = 0;
      for (const [x, y, z] of stacks)
        for (let j = 0; j < v.puffs; j++) {
          const p = (t * 0.16 + j / v.puffs + x * 0.37) % 1, r = (0.022 + p * 0.09) * (1 - p ** 4);
          puffs.setMatrixAt(i++, m.makeScale(r, r, r).setPosition(x + p * p * 0.3, y + p * 0.62, z + p * 0.08));
        }
      puffs.count = i;
      puffs.instanceMatrix.needsUpdate = true;
    },
  };
}
