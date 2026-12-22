import * as T from "three";
import { Kit, P, circle, glass, glow, leaf, metal, paver, rounded, sheet, water, wood, type Mat, type Paint } from "./builder";
import { tex } from "./atlas";
// Things that stand around the buildings: trees, vehicles, people, street furniture.
export const G = 0.1; // top of the lot
export const lot = (k: Kit, paint: Paint = paver(), edge: Paint = "#a7a398") => k.box(0, 0, 0, 0.98, G, 0.98, edge, paint);
// Ground patch on top of the lot.
export const patch = (k: Kit, x: number, z: number, w: number, d: number, paint: Paint, h = 0.004) => k.box(x, G, z, w, h, d, paint);
const greens = ["#4c7a30", "#3f6c2c", "#5d8a37", "#46743a"];
function blob(k: Kit, x: number, y: number, z: number, r: number, c: string, q = 0.82) {
  const g = new T.IcosahedronGeometry(r, k.rich ? 1 : 0), p = g.getAttribute("position"), v = new T.Vector3();
  const a = k.rnd() * 9;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const s = 1 + 0.16 * Math.sin(v.x * 60 + a) * Math.cos(v.z * 55 - a) + 0.08 * Math.sin(v.y * 90 + a);
    p.setXYZ(i, v.x * s, v.y * s * q, v.z * s);
  }
  k.geo(g, leaf(c), new T.Matrix4().setPosition(x, y, z));
}
export function tree(k: Kit, x: number, z: number, size = 1, y = G) {
  const s = size * 0.8;
  const c = k.pick(greens), h = 0.2 * s, n = k.rich ? 5 : 2;
  k.cyl(x, y, z, 0.02 * s, h, wood("#5f4a35"), { r2: 0.012 * s, n: 6 });
  if (k.rich) for (const a of [0.6, 2.9, 4.8]) k.bar([x, y + h * 0.7, z], [x + Math.cos(a) * 0.08 * s, y + h * 1.35, z + Math.sin(a) * 0.08 * s], 0.006 * s, "#5f4a35", 4);
  blob(k, x, y + h + 0.1 * s, z, 0.13 * s, c, 0.85);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + k.rnd(), d = 0.095 * s;
    blob(k, x + Math.cos(a) * d, y + h + (0.03 + k.rnd() * 0.07) * s, z + Math.sin(a) * d, (0.075 + k.rnd() * 0.035) * s, i % 2 ? c : k.pick(greens));
  }
}
export function palm(k: Kit, x: number, z: number, s = 1, y = G) {
  const lean = (k.rnd() - 0.5) * 0.1 * s, H = 0.42 * s;
  let px = x, py = y;
  for (let i = 1; i <= 3; i++) {
    const nx = x + lean * (i / 3) ** 2, ny = y + (H * i) / 3;
    k.bar([px, py, z], [nx, ny, z], (0.016 - i * 0.002) * s, "#8b7657", 6);
    px = nx;
    py = ny;
  }
  const n = k.rich ? 9 : 6, m: Mat = leaf(k.pick(["#466b2a", "#3c6229", "#527434"]));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + 0.3, r = (0.17 + 0.04 * k.rnd()) * s, c = Math.cos(a), q = Math.sin(a), w = 0.026 * s;
    const P0 = (t: number, side: number): [number, number, number] => [px + c * r * t - q * w * side * Math.sin(Math.PI * Math.min(0.95, t + 0.12)), py + (0.06 * Math.sin(t * 2.6) - 0.12 * t * t) * s - Math.abs(side) * 0.012 * s, z + q * r * t + c * w * side * Math.sin(Math.PI * Math.min(0.95, t + 0.12))];
    for (let j = 0; j < 3; j++)
      for (const side of [-1, 1]) {
        const a0 = P0(j / 3, 0), b0 = P0((j + 1) / 3, 0), a1 = P0(j / 3, side), b1 = P0((j + 1) / 3, side), up: [number, number, number] = [c * 0.7, 0.6, q * 0.7];
        const nn: [typeof up, typeof up, typeof up] = [up, up, up];
        k.tri(a0, b0, b1, m, undefined, nn);
        k.tri(b1, b0, a0, m, undefined, nn);
        k.tri(a0, b1, a1, m, undefined, nn);
        k.tri(a1, b1, a0, m, undefined, nn);
      }
  }
}
export function bush(k: Kit, x: number, z: number, r = 0.04, y = G) {
  blob(k, x, y + r * 0.6, z, r, k.pick(greens));
}
export function hedge(k: Kit, x: number, z: number, w: number, d: number, h = 0.045, y = G) {
  k.box(x, y, z, w, h, d, leaf("#4a7434"));
}
export function pot(k: Kit, x: number, z: number, y = G) {
  k.cyl(x, y, z, 0.014, 0.025, "#9c5236", { r2: 0.019, n: 7 });
  bush(k, x, z, 0.028, y + 0.02);
}
const carTones = ["#e7e5df", "#25292d", "#9aa0a4", "#7d1f22", "#2b4a73", "#c9c4b8"];
export function car(k: Kit, x: number, z: number, ry = Math.PI / 2, body: string = k.pick(carTones), kind: "car" | "taxi" | "police" | "ambulance" | "pickup" = "car", y = G) {
  k.at(x, y, z, ry, () => {
    const paint: Mat = { c: body, r: 0.3, m: 0.25 }, w = 0.105, van = kind === "ambulance";
    // Lower body from a side outline, cabin with sloped screens.
    k.box(0, 0.018, 0, w, 0.034, 0.25, paint);
    if (van) {
      k.box(0, 0.05, -0.02, w, 0.068, 0.2, paint);
      k.box(0, 0.065, 0.082, w * 0.94, 0.035, 0.012, glass("#2d3b44"));
      k.box(0, 0.06, -0.02, w + 0.003, 0.014, 0.205, "#c9302c");
      k.box(0, 0.118, 0.05, 0.07, 0.012, 0.016, glow("#3f7be0", 2));
    } else {
      const back = kind === "pickup" ? 0 : -0.085;
      k.prism([[-w / 2 + 0.004, 0.06], [w / 2 - 0.004, 0.06], [w / 2 - 0.004, back], [-w / 2 + 0.004, back]], 0.052, 0.035, glass("#27343c"), { scale: 0.8, top: kind === "taxi" ? "#2f8f4a" : paint });
      if (kind === "taxi") k.box(0, 0.087, -0.01, 0.03, 0.01, 0.014, glow("#ffe9a0", 2));
      if (kind === "police") k.box(0, 0.087, -0.01, 0.06, 0.01, 0.014, glow("#e23a2c", 2));
      if (kind === "police") k.box(0, 0.03, 0, w + 0.002, 0.012, 0.2, "#7a1f2b");
    }
    k.fine(() => {
      for (const s of [-1, 1]) {
        k.box(s * 0.036, 0.034, 0.1255, 0.022, 0.009, 0.003, glow("#fff4d6", 2));
        k.box(s * 0.038, 0.034, -0.1255, 0.02, 0.008, 0.003, glow("#d42a1c", 1.6));
        for (const d of [-0.078, 0.078]) k.geo(new T.CylinderGeometry(0.02, 0.02, 0.016, 9).rotateZ(Math.PI / 2), "#1a1b1d", new T.Matrix4().setPosition(s * 0.047, 0.02, d));
      }
    });
  });
}
export function moto(k: Kit, x: number, z: number, ry = 0, tone = k.pick(["#a62a24", "#24508a", "#26292c", "#b8bcc0", "#c2701f"]), rider = false, y = G) {
  if (!k.rich) return k.at(x, y, z, ry, () => k.box(0, 0.01, 0, 0.026, 0.045, 0.11, tone));
  k.at(x, y, z, ry, () => {
    for (const d of [-0.042, 0.042]) k.geo(new T.TorusGeometry(0.016, 0.0055, 4, 9).rotateY(Math.PI / 2), "#17181a", new T.Matrix4().setPosition(0, 0.021, d));
    k.box(0, 0.024, -0.02, 0.022, 0.022, 0.05, { c: tone, r: 0.35, m: 0.2 });
    k.box(0, 0.046, -0.026, 0.02, 0.009, 0.056, "#1d1f21");
    k.tilt(0, 0.022, 0.034, -0.32, 0, () => k.box(0, 0, 0, 0.022, 0.045, 0.01, { c: tone, r: 0.35, m: 0.2 }));
    k.box(0, 0.066, 0.022, 0.052, 0.005, 0.006, "#2a2d30");
    k.box(0, 0.056, 0.031, 0.015, 0.012, 0.008, glow("#fff1c8", 1.4));
    if (rider) person(k, 0, -0.018, "#e8761c", 0.036, 0.8);
  });
}
export function person(k: Kit, x: number, z: number, shirt = k.pick(["#c8553d", "#e8e4da", "#3f6f95", "#6a8f4a", "#d9b24a", "#7a5a80"]), y = G, s = 1) {
  if (!k.rich) return;
  k.box(x, y, z, 0.018 * s, 0.032 * s, 0.013 * s, k.pick(["#2c3440", "#4a4238", "#6b6f73"]));
  k.box(x, y + 0.032 * s, z, 0.024 * s, 0.03 * s, 0.015 * s, shirt);
  k.ball(x, y + 0.071 * s, z, 0.0095 * s, "#b98a66", 1.1, 6);
  k.ball(x, y + 0.075 * s, z - 0.002, 0.0098 * s, "#201a17", 0.8, 6);
}
export function crowd(k: Kit, x: number, z: number, w: number, d: number, n: number, y = G) {
  for (let i = 0; i < n; i++) person(k, x + (k.rnd() - 0.5) * w, z + (k.rnd() - 0.5) * d, undefined, y);
}
export function truck(k: Kit, x: number, z: number, ry: number, cab = "#2f5d8c", box: Paint = "#e8e5dc", len = 0.3, y = G) {
  k.at(x, y, z, ry, () => {
    k.box(0, 0.03, -0.035, 0.115, 0.1, len * 0.72, box);
    k.box(0, 0.02, len / 2 - 0.03, 0.108, 0.075, 0.065, { c: cab, r: 0.35 });
    k.box(0, 0.056, len / 2 + 0.003, 0.094, 0.028, 0.003, glass("#26333b"));
    k.box(0, 0.014, 0, 0.09, 0.016, len, "#2a2d30");
    k.fine(() => {
      for (const s of [-1, 1]) {
        k.box(s * 0.04, 0.026, len / 2 + 0.004, 0.016, 0.009, 0.003, glow("#fff4d6", 2));
        for (const d of [len / 2 - 0.035, -len * 0.2, -len * 0.36]) k.geo(new T.CylinderGeometry(0.023, 0.023, 0.02, 9).rotateZ(Math.PI / 2), "#1a1b1d", new T.Matrix4().setPosition(s * 0.05, 0.023, d));
      }
    });
  });
}
export function bus(k: Kit, x: number, z: number, ry: number, low = "#a3262a", high = "#ece0c2", len = 0.4, y = G) {
  k.at(x, y, z, ry, () => {
    const w = 0.12;
    k.box(0, 0.02, 0, w, 0.05, len, { c: low, r: 0.4 });
    k.box(0, 0.07, 0, w, 0.052, len, { c: high, r: 0.4 });
    k.box(0, 0.074, 0, w + 0.003, 0.032, len - 0.03, glass("#2b3942", 0.35));
    k.box(0, 0.08, len / 2 + 0.001, w - 0.02, 0.034, 0.003, glass("#22303a"));
    k.prism(rounded(0, 0, w, len, 0.02, 2), 0.122, 0.012, { c: high, r: 0.4 }, { scale: 0.95 });
    k.fine(() => {
      for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) k.box((s * (w + 0.004)) / 2, 0.072, (i * len) / 7.5, 0.002, 0.036, 0.006, high);
      for (const s of [-1, 1]) {
        k.box(s * 0.042, 0.035, len / 2 + 0.001, 0.018, 0.01, 0.003, glow("#fff4d6", 2));
        for (const d of [-len * 0.3, len * 0.32]) k.geo(new T.CylinderGeometry(0.023, 0.023, 0.014, 9).rotateZ(Math.PI / 2), "#1a1b1d", new T.Matrix4().setPosition(s * 0.055, 0.023, d));
      }
      k.box(0, 0.112, len / 2 + 0.002, 0.06, 0.01, 0.003, glow("#ffb63f", 1.6));
    });
  });
}
export function umbrella(k: Kit, x: number, z: number, a: string, b: string, r = 0.09, h = 0.15, y = G) {
  k.cyl(x, y, z, 0.004, h, "#c9ccc9", { n: 5 });
  const n = 8;
  for (let i = 0; i < n; i++) {
    const p = (i / n) * 6.283, q = ((i + 1) / n) * 6.283, c = i % 2 ? a : b;
    const A: [number, number, number] = [x + Math.cos(p) * r, y + h - 0.012, z + Math.sin(p) * r], B: [number, number, number] = [x + Math.cos(q) * r, y + h - 0.012, z + Math.sin(q) * r], C: [number, number, number] = [x, y + h + r * 0.36, z];
    k.tri(B, A, C, c);
    k.tri(A, B, C, c);
    k.tri(A, B, [B[0], B[1] - 0.014, B[2]], c);
    k.tri([B[0], B[1] - 0.014, B[2]], B, A, c);
  }
}
export function cart(k: Kit, x: number, z: number, ry = 0, a = "#e2c22f", b = "#2f7d46") {
  k.at(x, 0, z, ry, () => {
    k.box(0, G + 0.028, 0, 0.13, 0.045, 0.07, metal("#b4babc"));
    k.box(0, G + 0.074, 0, 0.14, 0.006, 0.08, metal("#d5d8d6"));
    k.fine(() => {
      k.box(-0.035, G + 0.08, 0, 0.05, 0.035, 0.05, glass("#a7bcc0", 0.6));
      k.box(0.03, G + 0.08, 0.005, 0.045, 0.012, 0.05, "#3a3430");
      k.box(0.03, G + 0.092, 0.005, 0.038, 0.005, 0.04, "#b5682c");
      k.picture(0, G + 0.032, 0.0365, 0.11, 0.032, tex("shop0"), 0.8);
      for (const s of [-1, 1]) k.geo(new T.TorusGeometry(0.02, 0.004, 4, 9).rotateY(Math.PI / 2), "#202224", new T.Matrix4().setPosition(s * 0.055, G + 0.024, -0.03));
      k.ball(0.02, G + 0.15, 0.02, 0.008, glow("#ffd98a", 5), 1, 6);
      person(k, 0.03, -0.06, "#33506e");
    });
    umbrella(k, 0, 0, a, b, 0.115, 0.17);
  });
}
export function table(k: Kit, x: number, z: number, tone = "#2f67a8") {
  k.box(x, G + 0.032, z, 0.05, 0.005, 0.05, tone);
  k.fine(() => {
    k.cyl(x, G, z, 0.005, 0.032, "#8d9396", { n: 5 });
    for (const [a, b] of [[0.038, 0], [-0.038, 0]]) k.box(x + a, G, z + b, 0.018, 0.02, 0.018, "#b8332b");
  });
}
export function flag(k: Kit, x: number, z: number, h = 0.42, y = G) {
  k.cyl(x, y, z, 0.006, h, metal("#d5d8d6"), { r2: 0.004, n: 6 });
  k.fine(() => k.ball(x, y + h, z, 0.008, "#d8b04a", 1, 6));
  waving(k, x + 0.004, y + h - 0.075, z, 0.1, 0.065);
}
export function waving(k: Kit, x: number, y: number, z: number, w: number, h: number) {
  const tones: [string, number, number][] = [["#a51931", 0, 1], ["#f0f0f0", 1, 1], ["#2d2a4a", 2, 2], ["#f0f0f0", 4, 1], ["#a51931", 5, 1]], seg = k.rich ? 5 : 1;
  for (const [c, at, n] of tones)
    for (let i = 0; i < seg; i++) {
      const m: Mat = { c, p: P.flag, r: 0.9 }, x0 = x + (w * i) / seg, x1 = x + (w * (i + 1)) / seg, y0 = y + (h * at) / 6, y1 = y + (h * (at + n)) / 6, a = i / seg, b = (i + 1) / seg;
      k.tri([x0, y0, z], [x1, y0, z], [x1, y1, z], m, [[a, 0], [b, 0], [b, 0]]);
      k.tri([x0, y0, z], [x1, y1, z], [x0, y1, z], m, [[a, 0], [b, 0], [a, 0]]);
      k.tri([x1, y0, z], [x0, y0, z], [x0, y1, z], m, [[b, 0], [a, 0], [a, 0]]);
      k.tri([x1, y0, z], [x0, y1, z], [x1, y1, z], m, [[b, 0], [a, 0], [b, 0]]);
    }
}
export function ac(k: Kit, x: number, y: number, z: number, s = 1) {
  k.fine(() => {
    k.box(x, y, z + 0.014 * s, 0.05 * s, 0.034 * s, 0.026 * s, "#d9d8d0");
    k.geo(new T.CircleGeometry(0.013 * s, 9), "#4b5054", new T.Matrix4().setPosition(x - 0.008 * s, y + 0.017 * s, z + 0.0275 * s));
  });
}
export function tank(k: Kit, x: number, y: number, z: number, r = 0.035, h = 0.075, c: Paint = metal("#b9c0c3")) {
  k.fine(() => {
    for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.box(x + a * r * 0.6, y, z + b * r * 0.6, 0.006, 0.025, 0.006, "#6e7478");
  });
  k.cyl(x, y + 0.025, z, r, h, c, { n: 10 });
  k.cyl(x, y + 0.025 + h, z, r, r * 0.35, c, { r2: r * 0.25, n: 10 });
}
// Low clutter for flat roofs.
export function roofKit(k: Kit, y: number, w: number, d: number, x = 0, z = 0) {
  k.around(w, d, (len) => k.box(0, y, -0.008, len, 0.028, 0.016, "#c3beb2"), undefined, x, z);
  k.fine(() => {
    k.box(x - w * 0.2, y, z - d * 0.2, w * 0.28, 0.08, d * 0.26, "#bdb8ac");
    for (let i = 0; i < 3; i++) k.box(x + w * (0.05 + i * 0.13), y, z - d * 0.22, w * 0.09, 0.03, d * 0.12, "#a9aeb0");
    k.bar([x + w * 0.3, y, z + d * 0.25], [x + w * 0.3, y + 0.14, z + d * 0.25], 0.003, "#8d9396", 4);
  });
  tank(k, x + w * 0.24, y, z + d * 0.08, Math.min(0.035, w * 0.06));
}
export function fence(k: Kit, c: Paint = "#c9c3b4", h = 0.07, gate = 0.3) {
  for (const s of [-1, 1]) {
    k.box(s * 0.475, G, 0, 0.016, h, 0.96, c);
    k.box(s * (0.24 + gate / 4), G, 0.475, 0.48 - gate / 2, h, 0.016, c);
    k.box((s * gate) / 2, G, 0.475, 0.03, h + 0.03, 0.03, c);
  }
  k.box(0, G, -0.475, 0.96, h, 0.016, c);
}
export function rail(k: Kit, x0: number, z0: number, x1: number, z1: number, y = G, h = 0.045, c: Paint = metal("#9aa1a4")) {
  k.bar([x0, y + h, z0], [x1, y + h, z1], 0.003, c, 4);
  k.fine(() => {
    k.bar([x0, y + h * 0.55, z0], [x1, y + h * 0.55, z1], 0.002, c, 4);
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.09));
    for (let i = 0; i <= n; i++) k.box(x0 + ((x1 - x0) * i) / n, y, z0 + ((z1 - z0) * i) / n, 0.005, h, 0.005, c);
  });
}
// Spirit house on a post.
export function shrine(k: Kit, x: number, z: number, s = 1) {
  k.cyl(x, G, z, 0.012 * s, 0.075 * s, "#efe6cf", { n: 6 });
  k.box(x, G + 0.075 * s, z, 0.07 * s, 0.008 * s, 0.07 * s, "#d8b04a");
  k.box(x, G + 0.083 * s, z, 0.036 * s, 0.032 * s, 0.036 * s, "#f3ead2");
  k.gable(x, G + 0.115 * s, z, 0.045 * s, 0.04 * s, 0.05 * s, "#b8452c", "#d8b04a", 0.008 * s);
  k.cyl(x, G + 0.15 * s, z, 0.005 * s, 0.035 * s, "#d8b04a", { r2: 0.0004, n: 5 });
}
export function sign(k: Kit, name: string, x: number, y: number, z: number, w: number, h = w * 0.207, g = 1.3) {
  k.box(x, y - 0.004, z - 0.006, w + 0.008, h + 0.008, 0.01, "#3a3f43");
  k.picture(x, y, z + 0.0005, w, h, tex(name), g);
}
export function lamp(k: Kit, x: number, z: number, h = 0.34, y = G) {
  k.cyl(x, y, z, 0.006, h, "#24332f", { r2: 0.004, n: 6 });
  k.bar([x, y + h, z], [x, y + h + 0.01, z + 0.05], 0.003, "#24332f", 4);
  k.cyl(x, y + h - 0.012, z + 0.05, 0.012, 0.014, glow("#ffe2a6", 4), { r2: 0.006, n: 7 });
}
export function pool(k: Kit, pts: [number, number][], y = G, tone = "#3aa3b8") {
  k.prism(pts, y, 0.012, "#e9e2d2", { top: "#e9e2d2" });
  const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
  k.prism(pts.map(([a, b]) => [cx + (a - cx) * 0.9, cz + (b - cz) * 0.88]), y, 0.0135, water(tone));
}
export function boat(k: Kit, x: number, y: number, z: number, ry: number, len = 0.34, hull: Paint = wood("#6b4227"), cover?: string) {
  k.at(x, y, z, ry, () => {
    const w = 0.032;
    k.prism([[-w * 0.6, len * 0.3], [0, len * 0.5], [w * 0.6, len * 0.3], [w, 0], [w * 0.6, -len * 0.42], [-w * 0.6, -len * 0.42], [-w, 0]], 0, 0.028, hull, { scale: 1.12, top: "#8b6a45" });
    k.bar([0, 0.02, len * 0.5], [0, 0.075, len * 0.62], 0.005, hull);
    if (cover) {
      const c = new T.CylinderGeometry(0.042, 0.042, len * 0.5, 8, 1, true, -1.3, 2.6).rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
      void c;
      k.box(0, 0.078, -len * 0.04, 0.074, 0.006, len * 0.5, cover);
      for (const s of [-1, 1]) for (const d of [-0.26, 0.18]) k.box(s * 0.032, 0.025, len * d, 0.004, 0.055, 0.004, "#c9ccc9");
    }
  });
}
export function crates(k: Kit, x: number, z: number, n: number, y = G) {
  for (let i = 0; i < n; i++) k.box(x + (i % 3) * 0.048, y + Math.floor(i / 3) * 0.036, z + (k.rnd() - 0.5) * 0.02, 0.044, 0.034, 0.044, wood(k.pick(["#b3895a", "#a37a4c", "#c29a68"])));
}
export function container(k: Kit, x: number, y: number, z: number, ry: number, c = k.pick(["#a63a2c", "#2f5f8f", "#c98a2b", "#3f7a55", "#8a8f92", "#7a3f5f"])) {
  k.at(x, y, z, ry, () => k.box(0, 0, 0, 0.09, 0.082, 0.21, sheet(c)));
}
export const disc = (k: Kit, x: number, y: number, z: number, r: number, h: number, paint: Paint, n = 20) => k.prism(circle(x, z, r, r, k.rich ? n : 10), y, h, paint, { smooth: true });
