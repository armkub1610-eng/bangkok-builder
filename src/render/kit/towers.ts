import { Kit, P, circle, facade, glass, glow, metal, paver, rounded, water, type Mat } from "./builder";
import { G, bush, car, crowd, flag, hedge, lot, palm, patch, person, pool, rail, roofKit, sign, tree } from "./parts";
import { tex } from "./atlas";
// Skyline: office and viewing towers, five-star hotels, city hotels and tech offices.
type V2 = [number, number];
const rect = (w: number, d: number, x = 0, z = 0): V2[] => [[x - w / 2, z + d / 2], [x + w / 2, z + d / 2], [x + w / 2, z - d / 2], [x - w / 2, z - d / 2]];
const white = "#dfe0da", steel = metal("#c3cacd"), gold = metal("#b8913f");
const wallGlass = (wall: string, pane: string, mu = 0.075, mv = 0.13): Mat => facade(P.curtain, wall, pane, mu, mv);
// Shared base: plaza, podium with lit shops, canopy, planting, cars.
function podium(k: Kit, o: { h?: number; wall?: string; pane?: string; name?: string; screen?: number; w?: number; d?: number } = {}) {
  const h = o.h ?? 0.36, w = o.w ?? 0.9, d = o.d ?? 0.76, z = -0.06, zf = z + d / 2;
  lot(k, paver("#b3aea3"));
  k.prism(rounded(0, z, w, d, 0.05, 2), G, h, facade(P.fins, o.wall ?? "#c9c6bc", o.pane ?? "#587688", 0.06, 0.12), { smooth: false, top: "#a3a199" });
  k.box(0, G, zf + 0.002, w * 0.86, 0.13, 0.008, "#2b3034");
  for (const [i, n] of ["in-gold", "in-shelf", "in-food"].entries()) k.picture((i - 1) * w * 0.29, G + 0.005, zf + 0.0066, w * 0.27, 0.12, tex(n), 1.6);
  k.box(0, G + 0.135, zf + 0.04, w * 0.5, 0.014, 0.11, "#e2e0d8");
  if (o.name) sign(k, o.name, 0, G + 0.17, zf + 0.012, 0.34, 0.07, 2);
  if (o.screen !== undefined) k.at(w / 2, 0, z + 0.05, Math.PI / 2, () => { k.box(0, G + 0.06, 0.004, 0.44, 0.27, 0.012, "#15181b"); k.picture(0, G + 0.072, 0.0108, 0.42, 0.24, tex("screen" + (o.screen! % 4)), 2); });
  k.fine(() => {
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) bush(k, s * (w / 2 - 0.035), z - d / 2 + 0.06 + i * (d / 9.5), 0.03, G + h);
    for (let i = 0; i < 8; i++) bush(k, -w / 2 + 0.07 + i * (w / 8.2), zf - 0.035, 0.03, G + h);
    crowd(k, 0, 0.42, 0.8, 0.06, 7);
  });
  tree(k, -0.42, 0.42, 0.75); tree(k, 0.42, 0.42, 0.75);
  car(k, 0.16, 0.43, Math.PI / 2, "#d6c22a", "taxi");
  return G + h;
}
const beacon = (k: Kit, x: number, y: number, z: number) => k.ball(x, y, z, 0.012, glow("#ff3b2a", 6), 1, 6);
const mast = (k: Kit, x: number, y: number, z: number, h: number) => { k.cyl(x, y, z, 0.012, h, steel, { r2: 0.003, n: 6 }); beacon(k, x, y + h, z); };
// Horizontal slab edges, only on the detailed version.
const bands = (k: Kit, pts: V2[], y: number, h: number, step: number, c: string, grow = 1.03) => { for (let q = y; q < y + h - 0.01; q += step) k.prism(grown(pts, grow), q, 0.014, c, { bottom: true }); };
const grown = (pts: V2[], s: number): V2[] => { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cz = pts.reduce((a, p) => a + p[1], 0) / pts.length; return pts.map(([a, b]) => [cx + (a - cx) * s, cz + (b - cz) * s]); };
const officeKinds: ((k: Kit) => void)[] = [
  // Blue glass shaft with gold corners and a stepped gold crown.
  (k) => {
    const y = podium(k, { screen: 2, name: "mallA" }), blue = wallGlass("#9fb3c0", "#4d86b8", 0.06), H = 3.5;
    k.box(0, y, -0.1, 0.62, H, 0.46, blue);
    k.box(0, y, -0.1, 0.32, H + 0.2, 0.56, blue);
    for (const x of [-0.31, 0.31]) for (const z of [-0.33, 0.13]) k.box(x, y, z, 0.03, H + 0.03, 0.03, gold);
    for (const x of [-0.16, 0.16]) k.box(x, y, 0.18, 0.018, H + 0.22, 0.016, gold);
    k.box(0, y + H, -0.1, 0.65, 0.04, 0.5, gold);
    for (const [i, s] of [0.46, 0.34, 0.23, 0.13].entries()) { k.box(0, y + H + 0.2 + i * 0.13, -0.1, s, 0.13, s * 0.92, facade(P.fins, "#c39b48", "#6f5a32", 0.03, 0.13)); k.box(0, y + H + 0.32 + i * 0.13, -0.1, s + 0.025, 0.014, s * 0.92 + 0.025, gold); }
    k.cyl(0, y + H + 0.72, -0.1, 0.06, 0.14, gold, { r2: 0.012, n: 8 }); mast(k, 0, y + H + 0.84, -0.1, 0.45);
  },
  // Broad curved curtain wall leaning inwards, with a giant screen at street level.
  (k) => {
    const y = podium(k, { h: 0.3, screen: 0 }), pts: V2[] = [], N = k.rich ? 14 : 7;
    for (let i = 0; i <= N; i++) { const a = Math.PI * (1 - i / N); pts.push([Math.cos(a) * 0.37, -0.2 + Math.sin(a) * 0.36]); }
    pts.push([0.37, -0.4], [-0.37, -0.4]);
    let q = y, s = 1;
    for (const [h, t] of [[0.7, 1.02], [1.5, 0.95], [1.1, 0.84], [0.6, 0.7]] as const) { k.prism(grown(pts, s), q, h, wallGlass("#a9bccb", "#5e95bf", 0.055, 0.12), { scale: t / s, smooth: true, top: "#a5adb0" }); s = t; q += h; k.prism(grown(pts, s * 1.012), q - 0.01, 0.02, steel, { smooth: true }); }
    k.box(0, y, -0.41, 0.5, 3.6, 0.06, facade(P.fins, "#aab4b8", "#55758a", 0.05, 0.12));
    k.box(0, G + 0.35, 0.185, 0.44, 0.27, 0.02, "#15181b"); k.picture(0, G + 0.362, 0.1965, 0.42, 0.245, tex("screen0"), 2.2);
    mast(k, 0.1, q, -0.2, 0.3); mast(k, -0.1, q, -0.2, 0.22);
  },
  // Slim bronze tower with bitten corners, open top frame.
  (k) => {
    const y = podium(k, { h: 0.3, wall: "#8d7458" }), m = facade(P.punched, "#8f7256", "#4c5a63", 0.06, 0.11), H = 3.9;
    k.box(0, y, -0.1, 0.42, H, 0.42, m);
    k.box(0, y + 0.02, -0.1, 0.47, H * 0.42, 0.47, facade(P.punched, "#a3876a", "#55656e", 0.06, 0.11));
    k.fine(() => { for (let i = 0; i < 30; i++) { const e = i % 2 ? 1 : -1, a = 0.045 + k.rnd() * 0.05; k.box(e * (0.21 + a / 2 - 0.01), y + H * 0.44 + (i / 30) * H * 0.52, -0.1 + (i % 3 === 0 ? 0.17 : -0.15 + k.rnd() * 0.3), a, 0.11, 0.08, facade(P.curtain, "#c7b79f", "#6d8b99", 0.05, 0.11)); } });
    for (const x of [-0.2, -0.1, 0, 0.1, 0.2]) for (const z of [-0.3, 0.1]) k.box(x, y + H, z, 0.016, 0.34, 0.016, "#7a5f46");
    for (const z of [-0.2, -0.1, 0]) for (const x of [-0.2, 0.2]) k.box(x, y + H, z, 0.016, 0.34, 0.016, "#7a5f46");
    k.around(0.42, 0.42, (w) => { for (const q of [0.16, 0.33]) k.box(0, y + H + q, -0.006, w, 0.014, 0.014, "#7a5f46"); }, undefined, 0, -0.1);
    k.box(0, y + H, -0.1, 0.24, 0.16, 0.24, "#5d4a38"); beacon(k, 0.2, y + H + 0.36, 0.1);
  },
  // Paired glass cylinders with winged crowns and a sky bridge.
  (k) => {
    const y = podium(k, { h: 0.28, screen: 3 });
    for (const [x, z, H] of [[-0.17, -0.16, 3.7], [0.17, -0.04, 3.3]]) {
      const c = circle(x, z, 0.185, 0.185, k.rich ? 26 : 12);
      k.prism(c, y, H, wallGlass("#b7ccd2", "#4c93a8", 0.055, 0.11), { smooth: true, top: "#8f9a9d" });
      k.fine(() => bands(k, c, y + 0.2, H, 0.44, "#dbe3e4", 1.035));
      k.cyl(x, y + H, z, 0.13, 0.12, wallGlass("#b7ccd2", "#4c93a8"), { n: 16 });
      k.fine(() => { for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, b = ((i + 1) / 8) * Math.PI, p = (t: number): [number, number, number] => [x + s * (0.185 - 0.05 * (1 - Math.cos(t)) * 0.5), y + H - 0.1 + Math.sin(t / 2) * 0.42, z + 0.13 * Math.cos(t)]; k.bar(p(a), p(b), 0.007, white, 4); } });
      beacon(k, x, y + H + 0.14, z);
    }
    k.box(0, y + 2.3, -0.1, 0.12, 0.09, 0.1, glass("#8fc0d0", 0.8));
  },
  // Older white office with deep horizontal ledges and rounded corners.
  (k) => {
    const y = podium(k, { h: 0.26, wall: "#d2cfc5", name: "mallB" }), c = rounded(0, -0.1, 0.66, 0.5, 0.14, k.rich ? 4 : 2), H = 2.6;
    k.prism(c, y, H, facade(P.ribbon, "#cfccc2", "#46545c", 0.09, 0.13), { smooth: true });
    k.fine(() => bands(k, c, y, H, 0.13, "#e4e1d8", 1.045));
    k.prism(rounded(0, -0.1, 0.5, 0.34, 0.1, 3), y + H, 0.22, facade(P.fins, "#cfccc2", "#46545c", 0.04, 0.2), { smooth: true });
    roofKit(k, y + H + 0.22, 0.38, 0.26, 0, -0.1);
  },
  // Riverside pair: dark glass with a full-height gold blade.
  (k) => {
    const y = podium(k, { h: 0.32, wall: "#a87f4a", pane: "#e0b56a", screen: 1 });
    for (const [x, H, z] of [[-0.2, 3.9, -0.14], [0.21, 3.45, -0.08]]) {
      const m = facade(P.condo, "#59656e", "#2c4456", 0.075, 0.115);
      k.prism(rounded(x - 0.075, z, 0.19, 0.38, 0.06, 3), y, H, m, { smooth: true }); k.prism(rounded(x + 0.085, z, 0.17, 0.32, 0.06, 3), y, H - 0.32, m, { smooth: true });
      k.box(x + 0.01, y, z + 0.19, 0.05, H + 0.12, 0.05, metal("#c79a3e")); k.box(x + 0.01, y, z + 0.2165, 0.03, H + 0.1, 0.004, glow("#e9ae45", 1.3));
      k.box(x + 0.01, y, z, 0.05, H + 0.12, 0.36, metal("#8a7448")); mast(k, x, y + H + 0.1, z, 0.35);
    }
  },
  // Green glass block with concrete storeys.
  (k) => {
    const y = podium(k, { h: 0.24 }), H = 2.2, c = rect(0.74, 0.56, 0, -0.1);
    k.prism(c, y, H, facade(P.ribbon, "#aeada2", "#5c8877", 0.1, 0.17));
    k.fine(() => bands(k, c, y, H, 0.17, "#c3c1b6", 1.03));
    k.around(0.74, 0.56, (w) => { for (const s of [-0.5, 0, 0.5]) k.box(s * (w - 0.03), y, 0.004, 0.028, H, 0.022, "#b9b7ac"); }, undefined, 0, -0.1);
    roofKit(k, y + H, 0.72, 0.54, 0, -0.1);
    k.box(0, y + H + 0.02, 0.1, 0.44, 0.2, 0.02, "#22262a"); k.picture(0, y + H + 0.04, 0.1105, 0.42, 0.16, tex("screen2"), 2.2);
  },
  // Silver tapering round tower with a ring deck near the top.
  (k) => {
    const y = podium(k, { h: 0.3, screen: 1 }), n = k.rich ? 28 : 12;
    let r = 0.29, q = y;
    for (const [h, r2] of [[1.4, 0.275], [1.5, 0.24], [1, 0.19]] as const) { k.prism(circle(0, -0.1, r, r, n), q, h, wallGlass("#d0d4d2", "#7396a8", 0.05, 0.1), { scale: r2 / r, smooth: true, top: "#a9adab" }); q += h; r = r2; }
    k.cyl(0, q - 0.02, -0.1, 0.25, 0.06, white, { n }); k.cyl(0, q + 0.04, -0.1, 0.24, 0.12, glass("#86b4c8", 1.6), { n }); k.cyl(0, q + 0.16, -0.1, 0.255, 0.03, white, { n });
    k.cyl(0, q + 0.19, -0.1, 0.13, 0.3, steel, { r2: 0.03, n: 14 }); mast(k, 0, q + 0.49, -0.1, 0.4);
  },
];
export const tower = (k: Kit) => officeKinds[k.v % officeKinds.length](k);
// Five-star hotels and condos: white balconies, sky garden, roof pool.
export const luxury = (k: Kit) => {
  const y = podium(k, { h: 0.3, name: "luxury", wall: "#d8d2c4" }), H = [3.3, 2.9, 3.1][k.v], f = 0.13;
  const shape: V2[] = k.v === 0 ? rounded(0, -0.12, 0.66, 0.42, 0.2, k.rich ? 4 : 2) : k.v === 1 ? [[-0.38, 0.02], [-0.06, 0.12], [0.28, 0.06], [0.38, -0.12], [0.3, -0.34], [-0.36, -0.34]] : rect(0.6, 0.4, 0, -0.12);
  const mid = y + H * 0.55, m = facade(P.condo, ["#dcdad2", "#cfd5d6", "#d9cdb9"][k.v], ["#5a7d92", "#3f6d8c", "#58646a"][k.v], 0.1, f);
  k.prism(shape, y, H * 0.55 - 0.16, m, { smooth: k.v === 0 }); k.prism(shape, mid, H * 0.45, m, { smooth: k.v === 0 });
  k.prism(grown(shape, 0.6), mid - 0.16, 0.16, "#8d938f");
  for (const [a, b] of shape.filter((_, i) => i % Math.ceil(shape.length / 6) === 0)) k.box(a * 0.86, mid - 0.16, -0.12 + (b + 0.12) * 0.86, 0.022, 0.16, 0.022, "#d9d7cf");
  k.fine(() => { bands(k, shape, y + f, H * 0.55 - 0.3, f, "#e9e7df", 1.07); bands(k, shape, mid, H * 0.45, f, "#e9e7df", 1.07); for (let i = 0; i < 6; i++) bush(k, -0.22 + i * 0.09, -0.02 - (i % 2) * 0.2, 0.05, mid - 0.16); });
  const top = y + H;
  k.prism(grown(shape, 1.05), top, 0.02, "#e9e7df");
  k.box(-0.1, top + 0.02, -0.08, 0.26, 0.02, 0.14, water("#4cb0c4"));
  k.box(0.16, top + 0.02, -0.18, 0.16, 0.16, 0.16, "#cfcbc0"); k.box(0.16, top + 0.18, -0.18, 0.22, 0.012, 0.22, "#e9e7df");
  k.fine(() => { palm(k, -0.24, -0.18, 0.4, top + 0.02); palm(k, 0.04, -0.2, 0.4, top + 0.02); });
  if (k.v === 2) { k.box(0, y, 0.085, 0.07, H + 0.2, 0.02, metal("#b8913f")); mast(k, 0, top + 0.2, 0.08, 0.2); }
  flag(k, -0.3, 0.42, 0.36); flag(k, 0.3, 0.42, 0.36);
};
export const hotel = (k: Kit) => {
  const y = podium(k, { h: 0.26, name: "hotel", wall: "#c9b18c", pane: "#7a6a52" }), H = [2.1, 1.8, 2.3][k.v];
  const m = facade(P.punched, ["#c9ad82", "#b9bdb9", "#a9745a"][k.v], "#4b5559", 0.085, 0.14);
  if (k.v === 1) {
    // Curved slab with a round restaurant on top.
    k.prism(rounded(0, -0.12, 0.76, 0.36, 0.17, k.rich ? 5 : 3), y, H, facade(P.ribbon, "#b9bdb9", "#46535a", 0.08, 0.13), { smooth: true });
    k.cyl(0.1, y + H, -0.12, 0.13, 0.08, "#c9ccc8", { n: 20 }); k.cyl(0.1, y + H + 0.08, -0.12, 0.21, 0.1, glass("#5f7480", 1.6), { n: 24, r2: 0.22 }); k.cyl(0.1, y + H + 0.18, -0.12, 0.23, 0.03, "#c9ccc8", { n: 24 });
  } else {
    k.box(0, y, -0.12, 0.7, H, 0.36, m); k.box(0, y, -0.12, 0.24, H + 0.16, 0.44, m);
    for (const x of [-0.35, 0.35]) k.box(x, y, -0.12, 0.04, H + 0.05, 0.39, "#e2d3b5");
    k.box(0, y + H, -0.12, 0.74, 0.03, 0.4, "#e2d3b5"); k.box(0, y + H + 0.16, -0.12, 0.28, 0.03, 0.48, "#e2d3b5");
    k.hip(0, y + H + 0.19, -0.12, 0.26, 0.2, 0.44, metal(k.v ? "#5f7f74" : "#8f6f3a"), 0.02); mast(k, 0, y + H + 0.37, -0.12, 0.2);
    k.box(0, y + H + 0.03, 0.05, 0.7, 0.012, 0.012, glow("#ffcf7a", 4));
  }
  // Tall blade sign and entrance canopy.
  k.box(0.4, y + 0.1, 0.09, 0.05, H * 0.55, 0.09, "#22262a"); k.box(0.4, y + 0.13, 0.137, 0.022, H * 0.5, 0.004, glow("#ffcf7a", 4));
  k.box(0, G + 0.14, 0.38, 0.36, 0.02, 0.14, "#7a2b24"); for (const x of [-0.16, 0.16]) k.cyl(x, G, 0.43, 0.011, 0.14, metal("#c79a3e"), { n: 8 });
  person(k, -0.05, 0.36, "#7a2b24"); person(k, 0.06, 0.36, "#7a2b24");
};
export const techoffice = (k: Kit) => {
  lot(k, { c: "#6f8f4a", p: P.grass, r: 1 });
  const H = 0.85 + k.v * 0.15, c = k.v === 1 ? circle(0, -0.12, 0.38, 0.29, k.rich ? 28 : 12) : rounded(-0.02, -0.12, 0.8, 0.54, k.v ? 0.16 : 0.06, 3);
  patch(k, 0, 0.32, 0.2, 0.34, paver("#c9c4b6"));
  k.prism(c, G, H, facade(P.curtain, "#c9d0cd", ["#6f9c98", "#6d98ad", "#7d9a88"][k.v], 0.07, 0.14), { smooth: true, top: { c: "#6f9a4a", p: P.grass } });
  k.fine(() => bands(k, c, G + 0.28, H - 0.28, 0.28, "#e4e6e1", 1.05));
  k.prism(grown(c, 1.05), G + H, 0.02, "#e4e6e1", { top: { c: "#6f9a4a", p: P.grass } });
  for (let i = 0; i < 4; i++) k.tilt(-0.24 + i * 0.12, G + H + 0.03, -0.2, 0.35, 0, () => k.box(0, 0, 0, 0.1, 0.008, 0.16, glass("#22324a")));
  k.fine(() => { for (let i = 0; i < 6; i++) bush(k, -0.25 + i * 0.1, 0.02, 0.035, G + H + 0.02); k.tilt(0.24, G + H + 0.08, -0.12, 0.5, -0.4, () => k.cyl(0, 0, 0, 0.02, 0.03, "#e4e6e1", { r2: 0.07, n: 14 })); });
  k.box(0, G, 0.18, 0.24, 0.3, 0.07, glass("#a7d3da", 1.3)); k.box(0, G + 0.3, 0.2, 0.3, 0.014, 0.14, white);
  for (const [x, z, s] of [[-0.38, 0.36, 1], [0.38, 0.36, 1], [-0.24, 0.42, 0.7], [0.42, -0.42, 0.7]]) tree(k, x, z, s);
  crowd(k, 0, 0.36, 0.2, 0.2, 5); hedge(k, 0.22, 0.43, 0.14, 0.04);
};
export const conference = (k: Kit) => {
  lot(k, paver("#b9b4a8"));
  // Long hall under a rising curved roof.
  const N = k.rich ? 14 : 7, zf = 0.2;
  k.box(0, G, -0.14, 0.9, 0.3, 0.66, facade(P.fins, "#c5cbcc", "#4f7f98", 0.05, 0.3));
  for (let i = 0; i < N; i++) {
    const a = i / N, b = (i + 1) / N, y = (t: number) => G + 0.3 + 0.2 * Math.sin(t * Math.PI) + 0.12 * t, x = (t: number) => -0.48 + 0.96 * t;
    k.quad([x(a), y(a), zf + 0.07], [x(b), y(b), zf + 0.07], [x(b), y(b), -0.49], [x(a), y(a), -0.49], { c: "#c7cfd2", p: P.metal, r: 0.35, m: 0.5 }, 0.5, 0.07);
    k.quad([x(b), y(b) - 0.012, zf + 0.07], [x(a), y(a) - 0.012, zf + 0.07], [x(a), y(a) - 0.012, -0.49], [x(b), y(b) - 0.012, -0.49], "#8f979a");
    k.quad([x(a), y(a) - 0.02, zf + 0.071], [x(b), y(b) - 0.02, zf + 0.071], [x(b), y(b), zf + 0.071], [x(a), y(a), zf + 0.071], "#eceeea");
    for (const [z, flip] of [[zf - 0.01, false], [-0.47, true]] as const) { const q: [number, number, number][] = [[x(a) * 0.94, G + 0.28, z], [x(b) * 0.94, G + 0.28, z], [x(b) * 0.94, y(b), z], [x(a) * 0.94, y(a), z]]; if (flip) k.quad(q[1], q[0], q[3], q[2], glass("#6fa0b8", 0.9)); else k.quad(q[0], q[1], q[2], q[3], glass("#6fa0b8", 0.9)); }
  }
  for (const x of [-0.36, -0.12, 0.12, 0.36]) k.bar([x, G, 0.26], [x, G + 0.36, 0.22], 0.012, white, 6);
  sign(k, "conference", 0, G + 0.17, 0.215, 0.4, 0.08, 2);
  for (let i = 0; i < 6; i++) { k.cyl(-0.4 + i * 0.06, G, 0.4, 0.004, 0.32, steel, { n: 5 }); k.box(-0.4 + i * 0.06 + 0.02, G + 0.22, 0.4, 0.038, 0.09, 0.004, ["#a51931", "#2f5f8f", "#2f7d46", "#e2c22f", "#dfe0da", "#8a4a78"][i]); }
  pool(k, circle(0.22, 0.38, 0.15, 0.06, 18)); k.fine(() => { for (let i = 0; i < 5; i++) k.cyl(0.12 + i * 0.05, G, 0.38, 0.004, 0.05 + 0.03 * (i % 2), { c: "#cfe9ef", g: 0.8 }, { r2: 0.001, n: 5 }); });
  palm(k, 0.44, 0.42, 0.8); palm(k, 0.02, 0.42, 0.8); crowd(k, -0.1, 0.34, 0.3, 0.05, 6);
};
