import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Bangkok street vehicles built from a few coloured boxes and merged into one geometry each, so
// a whole kind draws in a single instanced call. Models face +Z with the origin on the ground at
// the middle of the footprint. Sizes are in tiles (a car is about 0.22 x 0.42).
type Part = [w: number, h: number, d: number, x: number, y: number, z: number, color: string];
function build(parts: Part[]) {
  const list = parts.map(([w, h, d, x, y, z, color]) => {
    const g = new T.BoxGeometry(w, h, d).translate(x, y + h / 2, z).toNonIndexed(),
      c = new T.Color(color),
      paint = new Float32Array(g.getAttribute("position").count * 3);
    for (let i = 0; i < paint.length; i += 3) paint.set([c.r, c.g, c.b], i);
    g.setAttribute("color", new T.BufferAttribute(paint, 3));
    g.deleteAttribute("uv");
    return g;
  });
  return mergeGeometries(list)!;
}
const wheel = (x: number, z: number, r = 0.09): Part => [0.03, r, r, x, 0, z, "#1b1c1f"];
const glass = "#2a3946";
// Taxi: two-tone body, lit sign on the roof. Yellow-green and pink are the common liveries.
const taxi = (body: string, roof: string): Part[] => [
  [0.2, 0.06, 0.42, 0, 0.02, 0, body],
  [0.17, 0.06, 0.22, 0, 0.08, -0.02, roof],
  [0.18, 0.045, 0.2, 0, 0.085, -0.02, glass],
  [0.06, 0.025, 0.04, 0, 0.14, -0.02, "#fff2a8"],
  wheel(-0.1, 0.13), wheel(0.1, 0.13), wheel(-0.1, -0.13), wheel(0.1, -0.13),
];
const designs: Record<string, Part[]> = {
  moto: [
    wheel(0, 0.1, 0.1), wheel(0, -0.1, 0.1),
    [0.05, 0.05, 0.22, 0, 0.06, 0, "#c0392b"],
    [0.05, 0.1, 0.05, 0, 0.11, -0.03, "#f08a24"],
    [0.045, 0.045, 0.045, 0, 0.21, -0.03, "#e8c9a6"],
    [0.055, 0.02, 0.055, 0, 0.255, -0.03, "#1d4f91"],
  ],
  // Tuk-tuk: blue-yellow body, striped canopy, one front wheel and two rear.
  tuk: [
    [0.15, 0.05, 0.3, 0, 0.03, -0.02, "#1d6fd1"],
    [0.15, 0.04, 0.12, 0, 0.08, -0.08, "#f2c230"],
    [0.01, 0.1, 0.01, -0.07, 0.1, 0.07, "#d9d9d9"],
    [0.01, 0.1, 0.01, 0.07, 0.1, 0.07, "#d9d9d9"],
    [0.17, 0.02, 0.3, 0, 0.2, -0.03, "#e63b2e"],
    [0.17, 0.012, 0.1, 0, 0.215, -0.03, "#f6f0d6"],
    [0.1, 0.05, 0.08, 0, 0.1, 0.1, "#2c3d4f"],
    wheel(0, 0.17, 0.08), wheel(-0.09, -0.1, 0.09), wheel(0.09, -0.1, 0.09),
  ],
  // City bus: red lower body, cream upper body and roof, dark window band.
  bus: [
    [0.2, 0.07, 0.72, 0, 0.02, 0, "#b8232a"],
    [0.2, 0.07, 0.72, 0, 0.09, 0, "#f1e6c8"],
    [0.205, 0.04, 0.66, 0, 0.1, 0, glass],
    [0.2, 0.012, 0.72, 0, 0.16, 0, "#e9ddba"],
    [0.12, 0.02, 0.01, 0, 0.14, 0.365, "#ffd54a"],
    wheel(-0.1, 0.24, 0.1), wheel(0.1, 0.24, 0.1), wheel(-0.1, -0.22, 0.1), wheel(0.1, -0.22, 0.1),
  ],
  truck: [
    [0.26, 0.16, 0.42, 0, 0.05, -0.12, "#f4f4ef"],
    [0.26, 0.04, 0.42, 0, 0.21, -0.12, "#d8d8d2"],
    [0.24, 0.13, 0.16, 0, 0.04, 0.26, "#1f5e9e"],
    [0.22, 0.04, 0.02, 0, 0.1, 0.345, glass],
    wheel(-0.13, 0.25, 0.11), wheel(0.13, 0.25, 0.11), wheel(-0.13, -0.22, 0.11), wheel(0.13, -0.22, 0.11),
  ],
  taxiY: taxi("#f2d11f", "#35b24a"),
  taxiP: taxi("#e6458e", "#e6458e"),
};
export type Look = keyof typeof designs;
export function streetFleet(scene: T.Scene, capacity: number) {
  const material = new T.MeshLambertMaterial({ vertexColors: true }),
    meshes = Object.fromEntries(
      Object.entries(designs).map(([name, parts]) => {
        const mesh = new T.InstancedMesh(build(parts), material, capacity);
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
