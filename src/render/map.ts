import * as T from "three";
import { world as w, view } from "../config/balance";
const { sin, cos, abs, hypot } = Math;
export const river = (z: number) =>
  w.river[0] * sin(z / w.river[1]) + w.river[2] * sin(z / w.river[3]);
const canal = (x: number) => {
  const [center, amplitude, period] = x < 0 ? w.west : w.east;
  return center + amplitude * sin(x / period);
};
const coast = (x: number) =>
  w.coast + w.shore[0] * cos(x / w.shore[1]) + w.shore[2] * sin(x / w.shore[3]);
const island = (x: number, z: number) =>
  hypot(
    (x - w.islandX) / w.islandRadius[0],
    (z - w.islandZ) / w.islandRadius[1],
  );
export function district(x: number, z: number) {
  const half = w.size / 2;
  if (x < -half || z < -half || x >= half || z >= half) return -1;
  return (
    Math.floor((x + half) / w.district) +
    (w.size / w.district) * Math.floor((z + half) / w.district)
  );
}
export function terrain(x: number, z: number) {
  if (island(x, z) < 1) return "island";
  if (z > coast(x)) return "sea";
  if (abs(x - river(z)) < w.riverWidth / 2) return "river";
  if (
    x !== 0 &&
    Math.sign(x) * (x - river(z)) >= -1 &&
    abs(z - canal(x)) < w.canalWidth / 2
  )
    return "canal";
  return "land";
}
export function makeMap(scene: T.Scene) {
  let seed = w.seed;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const c = document.createElement("canvas"),
    n = (c.width = c.height = w.texture);
  const g = c.getContext("2d")!,
    scale = n / w.size,
    half = w.size / 2;
  g.translate(n / 2, n / 2);
  g.scale(scale, scale);
  g.fillStyle = "#469fa6";
  g.fillRect(-half, -half, w.size, w.size);
  function line(points: number[][], color: string, width: number) {
    g.beginPath();
    for (const [x, z] of points) g.lineTo(x, z);
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  const samples = Array.from({ length: 501 }, (_, i) => i / 2 - 125);
  g.beginPath();
  g.moveTo(-half, -half);
  for (const x of samples) g.lineTo(x, coast(x));
  g.lineTo(half, -half);
  g.closePath();
  g.fillStyle = "#9bb969";
  g.fill();
  for (let i = 0; i < 2300; i++) {
    const x = rand() * w.size - half,
      z = rand() * w.size - half;
    if (z < coast(x) - 10) {
      g.fillStyle = ["#c5ce6540", "#4c965535", "#e5d57945"][i % 3];
      g.fillRect(x, z, rand() * 7, rand() * 8);
    }
  }
  for (const [r, color] of [
    [1.2, "#66c6b6"],
    [1, "#f4da95"],
    [0.86, "#8bb95c"],
  ] as const) {
    g.beginPath();
    g.ellipse(
      w.islandX,
      w.islandZ,
      w.islandRadius[0] * r,
      w.islandRadius[1] * r,
      0,
      0,
      Math.PI * 2,
    );
    g.fillStyle = color;
    g.fill();
  }
  for (const [width, color] of [
    [1.1, "#dbcd86"],
    [0.55, "#73bbac"],
    [0, "#398e96"],
  ] as const) {
    line(
      samples.filter((z) => z <= 85).map((z) => [river(z), z]),
      color,
      w.riverWidth + width,
    );
    for (const side of [-1, 1])
      line(
        samples
          .filter((x) => side * x > 0)
          .map((x) => [x, canal(x)])
          .filter(([x, z]) => side * (x - river(z)) >= -1),
        color,
        w.canalWidth + width,
      );
  }
  for (let i = 0; i < 4000; i++) {
    const z = rand() * w.size - half,
      x = rand() * w.size - half;
    if (["sea", "river"].includes(terrain(x, z)))
      line(
        [
          [x, z],
          [x + rand(), z],
        ],
        "#c1fff64a",
        0.085,
      );
  }
  for (let x = -half; x <= half; x++) {
    const major = (x + half) % w.district === 0;
    const col = major ? "#f4fff5c0" : "#f5ffe71a";
    line(
      [
        [x, -half],
        [x, half],
      ],
      col,
      major ? 0.14 : 0.035,
    );
    line(
      [
        [-half, x],
        [half, x],
      ],
      col,
      major ? 0.14 : 0.035,
    );
  }
  const d = w.district;
  g.fillStyle = "#113f5030";
  for (let i = 0; i < (w.size / d) ** 2; i++)
    if (i !== w.start)
      g.fillRect(
        (i % (w.size / d)) * d - half,
        Math.floor(i / (w.size / d)) * d - half,
        d,
        d,
      );
  g.strokeStyle = "#fff5aa";
  g.lineWidth = 0.38;
  g.strokeRect(-d / 2, -d / 2, d, d);
  const groups = new Map<T.BufferGeometry, Array<[T.Matrix4, T.Color]>>();
  const box = new T.BoxGeometry(),
    tree = new T.IcosahedronGeometry(1, 0),
    roof = new T.CylinderGeometry(0.16, 1, 1, 4).rotateY(Math.PI / 4),
    spire = new T.ConeGeometry(0.5, 1, 8);
  function add(
    shape: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    h: number,
    color: string,
  ) {
    if (!groups.has(shape)) groups.set(shape, []);
    groups
      .get(shape)!
      .push([
        new T.Matrix4().makeScale(a, b, h).setPosition(x, y, z),
        new T.Color(color),
      ]);
  }
  function shadow(x: number, z: number, r: number) {
    g.fillStyle = "#163c3944";
    g.beginPath();
    g.ellipse(
      x - r * 0.5,
      z + r * 0.3,
      r * 1.35,
      r * 0.8,
      -0.45,
      0,
      Math.PI * 2,
    );
    g.fill();
  }
  for (let i = 0; i < 19000; i++) {
    const x = rand() * w.size - half,
      z =
        i < 3200
          ? coast(x) - rand() * 5
          : i < 3600
            ? w.islandZ + rand() * 14 - 7
            : rand() * w.size - half;
    const t = terrain(x, z);
    if (
      (t !== "land" && t !== "island") ||
      (t === "island" && island(x, z) > 0.8) ||
      (x > 6 && x < 26 && z > -10 && z < 11)
    )
      continue;
    if (
      i >= 3600 &&
      abs(x - river(z)) > 8 &&
      abs(z - canal(x)) > 3 &&
      sin(x * 0.31) + cos(z * 0.42) + rand() < 1.45
    )
      continue;
    const r = 0.29 + rand() * 0.57;
    shadow(x, z, r);
    add(
      tree,
      x,
      r * 0.86,
      z,
      r,
      r * 1.35,
      r,
      ["#276949", "#53953e", "#91b743", "#387e48", "#659f45"][i % 5],
    );
  }
  // Riverside shrine, a gilded stupa, market awnings and timber pier.
  add(box, 18, 0.1, 0, 12, 0.2, 15, "#dfc592");
  add(box, 18, 1, -2, 4, 2, 6, "#ffefcc");
  for (let i = 0; i < 3; i++) {
    add(roof, 18, 2.6 + i * 0.79, -2, 4.6 - i, 0.99, 6 - i, "#be4523");
    add(roof, 18, 2.12 + i * 0.79, -2, 4.8 - i, 0.16, 6.2 - i, "#ffbf36");
  }
  add(spire, 18, 5, -2, 0.6, 1.7, 0.6, "#ffcb3a");
  for (let i = 0; i < 6; i++)
    add(
      box,
      14,
      0.45 + i * 0.45,
      -5,
      3 - i * 0.42,
      0.48,
      3 - i * 0.42,
      "#ffc34a",
    );
  add(spire, 14, 4.1, -5, 1.8, 3.2, 1.8, "#ffdc63");
  for (let i = 0; i < 10; i++) {
    const x = 15 + (i % 5) * 2,
      z = 3 + Math.floor(i / 5) * 3;
    add(box, x, 0.72, z, 1.7, 1.1, 1.6, "#ffe1ab");
    add(
      roof,
      x,
      1.51,
      z,
      1.6,
      0.72,
      1.6,
      ["#de6540", "#20978d", "#f4b43c"][i % 3],
    );
  }
  add(box, 9, 0.26, 1, 10, 0.35, 1.3, "#885637");
  for (const z of [-17, -6, 2, 9, 19, 34, 55]) {
    const x = river(z) + rand() * 4 - 2;
    add(box, x, 0.2, z, 0.66, 0.32, 2.8, "#723e27");
    add(box, x, 0.54, z, 0.72, 0.16, 1.6, "#ffbc44");
  }
  for (const z of [-7, 0, 7]) {
    add(box, 12.2, 1, z, 0.12, 2, 0.12, "#564134");
    add(box, 12.2, 2, z, 0.48, 0.65, 0.48, "#ffcd66");
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const ground = new T.Mesh(
    new T.PlaneGeometry(w.size, w.size),
    new T.MeshLambertMaterial({ map: tex }),
  );
  ground.rotation.x = -Math.PI / 2;
  scene.add(ground);
  const ocean = new T.Mesh(
    new T.PlaneGeometry(3000, 3000),
    new T.MeshLambertMaterial({ color: "#378991" }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.12;
  scene.add(ocean);
  const foliage = new T.LOD();
  for (const [geometry, items] of groups) {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.MeshLambertMaterial({ flatShading: true }),
      items.length,
    );
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.computeBoundingSphere();
    if (geometry === tree) {
      foliage.addLevel(mesh, 0);
      foliage.addLevel(new T.Group(), view.lod);
      scene.add(foliage);
    } else scene.add(mesh);
  }
  return ground;
}
