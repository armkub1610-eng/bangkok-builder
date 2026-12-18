import * as T from "three";
import { type City, type Point, road, key } from "../sim/city";
import { cityRules as r } from "../config/balance";
export function buildings(scene: T.Scene) {
  const geometry = new T.BoxGeometry(),
    material = new T.MeshLambertMaterial();
  const cityMesh = new T.InstancedMesh(geometry, material, 30000);
  const preview = new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.76 }),
    2400,
  );
  cityMesh.count = preview.count = 0;
  scene.add(cityMesh, preview);
  const matrix = new T.Matrix4(),
    color = new T.Color();
  function cube(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: string,
  ) {
    const i = cityMesh.count++;
    cityMesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
    cityMesh.setColorAt(i, color.set(tint));
  }
  function flush(m: T.InstancedMesh) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }
  let stamp = "";
  function update(s: City) {
    const cells = Object.values(s.cells),
      hash =
        cells
          .map((c) => [c.x, c.z, c.kind, c.tier, !!c.signal].join(":"))
          .join("|") + s.fixed;
    if (hash === stamp) return;
    stamp = hash;
    cityMesh.count = 0;
    const [cx, cz] = r.starts[s.start];
    if (s.start === 1)
      for (let i = 0; i < 7; i++)
        cube(
          cx - 15 + i,
          0.03,
          cz - 15,
          0.87,
          0.06,
          8,
          i % 2 ? "#9eb73c" : "#d6c443",
        );
    if (s.start === 2)
      for (let i = 0; i < 6; i++) {
        cube(cx + i * 2, 0.4, cz + 6, 1, 0.8, 1, "#995934");
        cube(cx + i * 2, 0.9, cz + 6, 1.3, 0.2, 1.3, "#d55a35");
      }
    for (const c of cells) {
      const x = c.x + 0.5,
        z = c.z + 0.5;
      if (road(c)) {
        const horizontal =
          road(s.cells[key(c.x + 1, c.z)]) || road(s.cells[key(c.x - 1, c.z)]);
        cube(x, 0.045, z, 1, 0.09, 1, "#485159");
        if (c.kind !== "soi")
          cube(
            x,
            0.096,
            z,
            horizontal ? 0.58 : 0.055,
            0.012,
            horizontal ? 0.055 : 0.58,
            "#ffdf85",
          );
        if (c.kind === "main")
          for (const sign of [-1, 1])
            cube(x, 0.098, z + sign * 0.39, 1, 0.02, 0.055, "#ffffff");
        if (c.signal || (s.fixed && c.x === cx && c.z === cz)) {
          cube(x + 0.32, 0.51, z + 0.32, 0.07, 1, 0.07, "#293843");
          cube(
            x + 0.32,
            1.06,
            z + 0.32,
            0.23,
            0.26,
            0.23,
            c.signal ? "#ff3924" : "#fff094",
          );
        }
        continue;
      }
      const home = c.kind === "home",
        shop = c.kind === "shop";
      cube(
        x,
        0.055,
        z,
        0.98,
        0.11,
        0.98,
        home ? "#58d987" : shop ? "#45b8f2" : "#ffeeae",
      );
      if (!c.tier && (home || shop)) continue;
      const h = home ? 0.52 * c.tier : shop ? 0.77 : 1.32;
      cube(
        x,
        h / 2 + 0.11,
        z,
        0.78,
        h,
        0.76,
        home ? "#ffdfb9" : shop ? "#b2e3f6" : "#fcf4d7",
      );
      cube(
        x,
        h + 0.17,
        z,
        0.87,
        0.14,
        0.85,
        home
          ? ["", "#a64c2c", "#e57142", "#ab4240"][c.tier]
          : shop
            ? "#157f9c"
            : c.kind === "police"
              ? "#34428c"
              : "#e04241",
      );
      for (let floor = 0; floor < Math.max(1, c.tier); floor++)
        cube(x, 0.38 + floor * 0.5, z + 0.39, 0.56, 0.21, 0.04, "#34576a");
      if (shop || c.tier === 3)
        cube(x, 0.54, z + 0.5, 0.84, 0.09, 0.29, "#ffc638");
      if (c.kind === "clinic") {
        cube(x, 1.6, z, 0.55, 0.05, 0.17, "white");
        cube(x, 1.6, z, 0.17, 0.05, 0.55, "white");
      }
    }
    flush(cityMesh);
  }
  function mark(points: Point[], bad: boolean) {
    preview.count = 0;
    for (const [x, z] of points.slice(0, preview.instanceMatrix.count))
      preview.setMatrixAt(
        preview.count++,
        matrix.makeScale(0.94, 0.08, 0.94).setPosition(x + 0.5, 0.17, z + 0.5),
      );
    preview.material.color.set(bad ? "#ff514e" : "#ffdd4d");
    flush(preview);
  }
  return { update, mark };
}
