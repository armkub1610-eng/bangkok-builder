import * as T from "three";
import { kitMaterial, vehicle } from "./kit";

// Bangkok street vehicles. Each kind is one merged model drawn with a single instanced call.
// Models face +Z with the origin on the ground at the middle of the footprint; sizes are in tiles
// (a car is about 0.18 x 0.42).
const looks = ["moto", "tuk", "bus", "truck", "taxiY", "taxiP", "car0", "car1", "car2", "car3", "car4", "walker0", "walker1", "walker2", "walker3"] as const;
export type Look = (typeof looks)[number];
export function streetFleet(scene: T.Scene, capacity: number) {
  const { material, night } = kitMaterial(),
    meshes = Object.fromEntries(
      looks.map((name) => {
        const mesh = new T.InstancedMesh(vehicle(name), material, capacity);
        mesh.count = 0;
        mesh.castShadow = true;
        scene.add(mesh);
        return [name, mesh];
      }),
    ) as Record<string, T.InstancedMesh>;
  const m = new T.Matrix4(),
    p = new T.Vector3(),
    q = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0),
    s = new T.Vector3(),
    counts: Record<string, number> = {};
  return {
    light(dark: number) {
      night.value = dark;
    },
    begin() {
      for (const k of Object.keys(meshes)) counts[k] = 0;
    },
    put(look: Look, x: number, y: number, z: number, angle: number, grow: number) {
      const mesh = meshes[look];
      if (!mesh || counts[look] >= capacity) return false;
      mesh.setMatrixAt(counts[look]++, m.compose(p.set(x, y, z), q.setFromAxisAngle(up, angle), s.setScalar(grow)));
      return true;
    },
    end() {
      for (const [k, mesh] of Object.entries(meshes)) {
        mesh.count = counts[k];
        mesh.instanceMatrix.needsUpdate = true;
        if (counts[k]) mesh.computeBoundingSphere();
      }
    },
    visible(on: boolean) {
      for (const mesh of Object.values(meshes)) mesh.visible = on;
    },
  };
}
