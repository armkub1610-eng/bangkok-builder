import { Kit, P, circle, facade, glass, glow, lawn, metal, paver, sheet, tar, tiles, wood } from "./builder";
import { G, ac, bush, car, crowd, fence, flag, hedge, lamp, lot, moto, palm, patch, person, pot, rail, roofKit, shrine, sign, tree, truck } from "./parts";
import { tex } from "./atlas";
// Police, fire, health, schools, courts.
const cream = "#dcd6c6", cement = "#c2beb2", maroon = "#7a1f2b", steel = metal();
const windows = (k: Kit, xs: number[], y: number, z: number, w = 0.08, h = 0.085) => xs.forEach((x) => k.win(x, y, z, w, h));
const spread = (n: number, w: number) => Array.from({ length: n }, (_, i) => (n < 2 ? 0 : -w / 2 + (i * w) / (n - 1)));
export const police = (k: Kit) => {
  lot(k, paver());
  k.box(-0.06, G, -0.1, 0.46, 0.28, 0.4, "#e2dccd"); k.box(-0.06, G + 0.2, -0.1, 0.47, 0.04, 0.41, maroon);
  k.hip(-0.06, G + 0.28, -0.1, 0.46, 0.13, 0.4, tiles("#8c2f2a"), 0.05);
  k.box(0.02, G + 0.05, 0.102, 0.24, 0.12, 0.012, "#30363a"); k.win(0.02, G + 0.06, 0.109, 0.22, 0.1); k.box(-0.22, G, 0.102, 0.08, 0.16, 0.012, "#5b636a");
  sign(k, "booth", -0.06, G + 0.195, 0.115, 0.26, 0.052); ac(k, 0.12, G + 0.03, 0.1);
  k.cyl(-0.06, G + 0.38, -0.1, 0.008, 0.2, steel, { n: 6 }); k.ball(-0.06, G + 0.58, -0.1, 0.014, glow("#ff3b2a", 5));
  for (const x of [-0.36, -0.28]) moto(k, x, 0.34, 0.3, maroon); car(k, 0.26, 0.34, Math.PI / 2, "#e9e7e0", "police");
  for (const x of [0.04, 0.44]) { k.cyl(x, G, 0.44, 0.013, 0.045, "#d9641f", { r2: 0.003, n: 7 }); } person(k, -0.1, 0.24, "#6b5a3a"); tree(k, 0.38, -0.3, 1); flag(k, -0.4, 0.14);
};
export const station = (k: Kit) => {
  lot(k, tar("#6b6e6e")); fence(k, cream, 0.06, 0.34);
  const f = 0.17;
  k.box(0, G, -0.16, 0.8, f * 4, 0.44, "#d3cdbd", "#8f8d86");
  for (let i = 0; i < 4; i++) { if (i) k.box(0, G + i * f - 0.008, 0.075, 0.8, 0.014, 0.05, "#ece7da"); for (const x of [-0.32, -0.2, 0.2, 0.32]) k.win(x, G + i * f + 0.045, 0.061, 0.085, 0.085); }
  k.box(0, G, 0.075, 0.24, f * 4 + 0.07, 0.05, maroon); k.box(0, G + 0.19, 0.103, 0.15, 0.4, 0.008, glass("#54748a", 0.8)); k.box(0, G + 0.6, 0.106, 0.09, 0.09, 0.01, metal("#c79a3e")); k.cyl(0, G + 0.66, 0.108, 0.02, 0.05, metal("#c79a3e"), { r2: 0.002, n: 6 });
  k.box(0, G + 0.155, 0.17, 0.34, 0.02, 0.18, "#ece7da"); for (const x of [-0.15, 0.15]) k.cyl(x, G, 0.24, 0.014, 0.155, "#ece7da", { n: 10 }); sign(k, "police", 0, G + 0.175, 0.262, 0.32, 0.062);
  for (let i = 0; i < 3; i++) k.box(0, G, 0.27 - i * 0.02, 0.26, 0.012 * (i + 1), 0.02, cement);
  roofKit(k, G + f * 4, 0.8, 0.44, 0, -0.16); k.cyl(0.28, G + f * 4, -0.24, 0.01, 0.42, metal("#b5402f"), { r2: 0.004, n: 5 }); k.ball(0.28, G + f * 4 + 0.42, -0.24, 0.012, glow("#ff3b2a", 6));
  for (const x of [-0.36, -0.22]) car(k, x, 0.36, 0, "#e9e7e0", "police"); car(k, 0.34, 0.36, 0, "#e9e7e0", "police"); for (const x of [0.2, 0.26]) moto(k, x, 0.4, 0.1, maroon); flag(k, 0.13, 0.36, 0.5); person(k, -0.06, 0.32, "#6b5a3a"); person(k, 0.04, 0.33, "#6b5a3a");
};
function fireTruck(k: Kit, x: number, z: number, ry: number) {
  truck(k, x, z, ry, "#b3261e", "#b3261e", 0.34);
  k.fine(() => k.at(x, G, z, ry, () => { k.box(0, 0.09, -0.03, 0.118, 0.012, 0.24, "#efece2"); for (const s of [-1, 1]) k.box(s * 0.024, 0.142, -0.02, 0.006, 0.008, 0.3, metal("#d5d8d6")); for (let i = 0; i < 8; i++) k.box(0, 0.142, -0.15 + i * 0.037, 0.048, 0.005, 0.005, metal("#d5d8d6")); k.box(0, 0.098, 0.14, 0.07, 0.012, 0.018, glow("#ff3b2a", 5)); }));
}
function bays(k: Kit, xs: number[], z: number, w: number, h: number) {
  for (const [i, x] of xs.entries()) { k.box(x, G, z, w + 0.02, h + 0.015, 0.008, "#efece2"); if (i === 0) { k.box(x, G, z + 0.004, w, h, 0.006, "#23272a"); } else { k.box(x, G, z + 0.004, w, h, 0.008, sheet("#a8362c")); k.fine(() => k.box(x, G + h * 0.62, z + 0.009, w * 0.8, 0.03, 0.004, glass("#475a64", 0.8))); } }
}
export const fire = (k: Kit) => {
  lot(k, paver("#a9a59a")); k.box(-0.1, G, -0.14, 0.52, 0.34, 0.46, "#cfc8b8"); k.box(-0.1, G + 0.34, -0.14, 0.56, 0.03, 0.5, "#9c2a22"); bays(k, [-0.1], 0.092, 0.26, 0.22);
  sign(k, "fire", -0.1, G + 0.25, 0.1, 0.36, 0.07); fireTruck(k, -0.1, 0.26, 0);
  k.cyl(0.32, G, -0.2, 0.1, 0.34, metal("#a53b30"), { n: 18 }); k.cyl(0.32, G + 0.34, -0.2, 0.1, 0.04, metal("#c9ccc9"), { r2: 0.02, n: 18 });
  for (const x of [0.2, 0.34]) { k.cyl(x, G, 0.34, 0.017, 0.06, "#b3261e", { n: 9 }); k.ball(x, G + 0.06, 0.34, 0.019, "#b3261e"); k.bar([x - 0.03, G + 0.038, 0.34], [x + 0.03, G + 0.038, 0.34], 0.008, "#c9a23f"); } person(k, 0.12, 0.3, "#c2701f"); person(k, 0.26, 0.24, "#c2701f"); tree(k, 0.4, 0.14, 0.7);
};
export const brigade = (k: Kit) => {
  lot(k, paver("#a9a59a")); k.box(-0.08, G, -0.18, 0.76, 0.5, 0.48, "#cdc6b6", "#8f8d86"); k.box(-0.08, G + 0.25, -0.18, 0.77, 0.03, 0.49, "#9c2a22"); k.box(-0.08, G + 0.5, -0.18, 0.8, 0.03, 0.52, "#9c2a22");
  bays(k, [-0.32, -0.08, 0.16], 0.064, 0.19, 0.21); windows(k, spread(5, 0.6).map((x) => x - 0.08), G + 0.34, 0.061, 0.09, 0.1); sign(k, "fire", -0.08, G + 0.262, 0.078, 0.34, 0.06);
  k.box(0.38, G, -0.28, 0.15, 1.05, 0.15, "#cdc6b6"); for (let i = 0; i < 5; i++) { k.box(0.38, G + 0.2 + i * 0.19, -0.28, 0.17, 0.02, 0.17, "#9c2a22"); k.win(0.38, G + 0.09 + i * 0.19, -0.204, 0.06, 0.08); }
  k.hip(0.38, G + 1.05, -0.28, 0.16, 0.1, 0.16, tiles("#8c2f2a"), 0.03); fireTruck(k, -0.32, 0.27, 0); fireTruck(k, 0.18, 0.4, Math.PI / 2); flag(k, 0.42, 0.24, 0.5); person(k, -0.08, 0.24, "#c2701f"); person(k, -0.02, 0.28, "#c2701f"); person(k, 0.05, 0.22, "#c2701f"); roofKit(k, G + 0.53, 0.7, 0.42, -0.1, -0.2);
};
const cross = (k: Kit, x: number, y: number, z: number, s: number) => { k.box(x, y, z, s * 0.34, s, 0.012, glow("#1f9d5c", 1.6)); k.box(x, y + s * 0.33, z, s, s * 0.34, 0.012, glow("#1f9d5c", 1.6)); };
export const clinic = (k: Kit) => {
  lot(k, paver("#bdb8ac")); k.box(-0.04, G, -0.16, 0.76, 0.25, 0.46, "#e4e2d9", "#a3a199"); k.box(-0.04, G + 0.25, -0.16, 0.8, 0.025, 0.5, "#5fa585"); k.box(-0.2, G + 0.275, -0.2, 0.36, 0.17, 0.34, "#e4e2d9"); k.box(-0.2, G + 0.445, -0.2, 0.4, 0.02, 0.38, "#5fa585"); windows(k, [-0.3, -0.2, -0.1], G + 0.32, -0.029);
  k.box(0.0, G, 0.072, 0.2, 0.17, 0.008, glass("#8fb9c0", 1.4)); windows(k, [-0.34, -0.22, 0.2, 0.3], G + 0.08, 0.071, 0.08, 0.1); k.box(0, G + 0.185, 0.19, 0.34, 0.018, 0.24, "#5fa585"); for (const x of [-0.15, 0.15]) k.cyl(x, G, 0.28, 0.01, 0.185, "#e4e2d9", { n: 8 });
  sign(k, "clinic", 0, G + 0.203, 0.312, 0.32, 0.06); k.box(0.24, G + 0.275, -0.02, 0.17, 0.17, 0.03, "#f0eee6"); cross(k, 0.24, G + 0.295, 0.0, 0.13); car(k, 0.02, 0.4, Math.PI / 2, "#eceae3", "ambulance"); tree(k, 0.4, 0.3, 0.9); tree(k, -0.4, 0.34, 0.8); for (const x of [-0.24, -0.18]) pot(k, x, 0.12); person(k, -0.06, 0.24); person(k, 0.08, 0.2, "#eceae3"); k.box(0.26, G + 0.02, 0.2, 0.12, 0.01, 0.035, wood()); roofKit(k, G + 0.275, 0.3, 0.3, 0.2, -0.22);
};
export const hospital = (k: Kit) => {
  lot(k, paver("#b9b4a8")); const m = facade(P.ribbon, "#dddcd4", "#51707e", 0.09, 0.14);
  k.box(-0.16, G, -0.2, 0.52, 1.26, 0.38, m); k.box(-0.16, G, -0.2, 0.12, 1.36, 0.42, "#5fa585"); k.box(0.24, G, -0.24, 0.32, 0.7, 0.42, m); k.box(0, G, 0.02, 0.86, 0.22, 0.3, "#e4e2d9", "#a3a199"); k.fine(() => { for (let i = 1; i < 9; i++) { k.box(-0.16, G + i * 0.14, -0.2, 0.55, 0.012, 0.41, "#efeee7"); if (i < 5) k.box(0.24, G + i * 0.14, -0.24, 0.35, 0.012, 0.45, "#efeee7"); } });
  k.cyl(-0.16, G + 1.36, -0.2, 0.17, 0.02, "#7f8a86", { n: 24 }); k.at(-0.16, G + 1.3805, -0.2, 0, () => k.tilt(0, 0, 0, -Math.PI / 2, 0, () => k.picture(0, -0.1, 0.001, 0.2, 0.2, tex("H"), 1.2)));
  // Helicopter.
  k.fine(() => { k.ball(-0.16, G + 1.43, -0.18, 0.04, "#d7dbd9", 0.8); k.bar([-0.16, G + 1.435, -0.2], [-0.16, G + 1.45, -0.33], 0.008, "#d7dbd9"); k.box(-0.16, G + 1.47, -0.18, 0.26, 0.003, 0.012, "#3a4045"); k.box(-0.16, G + 1.47, -0.18, 0.012, 0.003, 0.26, "#3a4045"); });
  roofKit(k, G + 0.7, 0.3, 0.38, 0.24, -0.24); cross(k, 0.24, G + 0.44, -0.02, 0.16); sign(k, "hospital", -0.2, G + 0.225, 0.16, 0.36, 0.072, 1.8); front2(k); k.box(0.26, G + 0.16, 0.25, 0.32, 0.03, 0.17, "#b3302a"); for (const x of [0.12, 0.4]) k.cyl(x, G, 0.32, 0.012, 0.16, "#e4e2d9", { n: 8 }); sign(k, "emergency", 0.26, G + 0.155, 0.337, 0.2, 0.04, 2.4);
  car(k, 0.26, 0.27, Math.PI / 2, "#eceae3", "ambulance"); car(k, 0.02, 0.42, Math.PI / 2, "#eceae3", "ambulance"); for (const x of [-0.42, -0.26]) tree(k, x, 0.38, 0.8); crowd(k, -0.14, 0.26, 0.3, 0.08, 5); flag(k, -0.1, 0.4);
};
const front2 = (k: Kit) => { k.box(-0.2, G, 0.172, 0.34, 0.17, 0.008, glass("#84abb8", 1.5)); windows(k, [0.14, 0.26, 0.38], G + 0.03, 0.171, 0.08, 0.1); };
// School wing with open corridors on the yard side.
function wing(k: Kit, x: number, z: number, ry: number, len: number, floors: number, wall: string, roof: string) {
  k.at(x, 0, z, ry, () => {
    const f = 0.15, d = 0.17; k.box(0, G, -0.02, len, floors * f, d - 0.04, wall);
    for (let i = 0; i < floors; i++) { const y = G + i * f; k.box(0, y, d / 2 - 0.01, len, 0.01, 0.055, "#cfc8b6"); if (i) k.box(0, y + 0.01, d / 2 + 0.015, len, 0.035, 0.006, wall); const n = Math.max(2, Math.round(len / 0.12)); for (const q of spread(n, len - 0.1)) k.win(q, y + 0.045, d / 2 - 0.0395, 0.075, 0.075, "#efe9da"); k.fine(() => { for (const q of spread(n + 1, len - 0.012)) k.box(q, y, d / 2 + 0.012, 0.011, f, 0.011, "#efe9da"); }); }
    k.gable(0, G + floors * f, 0, len, 0.075, d, tiles(roof), wall, 0.025);
  });
}
export const school = (k: Kit) => {
  lot(k, lawn()); wing(k, 0, -0.38, 0, 0.92, 2, "#dcc78e", "#9c4a30"); wing(k, -0.38, -0.06, Math.PI / 2, 0.42, 2, "#dcc78e", "#9c4a30"); wing(k, 0.38, -0.06, -Math.PI / 2, 0.42, 2, "#dcc78e", "#9c4a30");
  patch(k, 0, -0.1, 0.52, 0.34, paver("#c9c2ae")); flag(k, 0, -0.06, 0.4); ground(k, "field", 0, 0.3, 0.72, 0.25); for (const s of [-1, 1]) { k.bar([s * 0.33, G, 0.26], [s * 0.33, G + 0.05, 0.26], 0.003, "#fff"); k.bar([s * 0.33, G, 0.34], [s * 0.33, G + 0.05, 0.34], 0.003, "#fff"); k.bar([s * 0.33, G + 0.05, 0.26], [s * 0.33, G + 0.05, 0.34], 0.003, "#fff"); }
  crowd(k, 0, -0.1, 0.44, 0.24, 9); crowd(k, 0, 0.3, 0.5, 0.2, 5); fence(k, "#e2dbc6", 0.05, 0.2); sign(k, "school", -0.27, G + 0.06, 0.486, 0.3, 0.06); tree(k, 0.42, 0.24, 0.75); tree(k, -0.42, 0.24, 0.75);
};
const ground = (k: Kit, name: string, x: number, z: number, w: number, d: number) => k.tilt(x, G + 0.006, z, -Math.PI / 2, 0, () => k.picture(0, -d / 2, 0, w, d, tex(name), 0.05));
export const secondary = (k: Kit) => {
  lot(k, lawn()); wing(k, 0, -0.38, 0, 0.92, 4, "#d9d7cc", "#4a6a85"); wing(k, -0.38, -0.04, Math.PI / 2, 0.46, 3, "#d9d7cc", "#4a6a85"); patch(k, -0.06, -0.12, 0.4, 0.3, paver("#c9c2ae")); ground(k, "court-floor", 0.18, 0.18, 0.5, 0.32);
  for (const s of [-1, 1]) { k.bar([0.18 + s * 0.24, G, 0.18], [0.18 + s * 0.24, G + 0.13, 0.18], 0.005, "#30363a"); k.box(0.18 + s * 0.225, G + 0.1, 0.18, 0.006, 0.045, 0.06, "#eceae3"); }
  // Covered assembly hall.
  k.box(-0.25, G, 0.36, 0.34, 0.12, 0.16, "#e2ddd0"); k.gable(-0.25, G + 0.12, 0.36, 0.34, 0.06, 0.16, sheet("#4a6a85"), "#e2ddd0", 0.02); flag(k, 0, -0.1, 0.44); crowd(k, -0.05, -0.12, 0.34, 0.2, 7); crowd(k, 0.18, 0.18, 0.36, 0.2, 5); fence(k, "#d6d4c8", 0.05, 0.2); sign(k, "secondary", 0.28, G + 0.06, 0.486, 0.3, 0.06); tree(k, 0.42, -0.14, 0.8); tree(k, 0.42, 0.42, 0.7);
};
export const university = (k: Kit) => {
  lot(k, lawn("#6c9148")); k.box(0, G, -0.24, 0.84, 0.36, 0.3, "#d6c6a6"); windows(k, [-0.36, -0.27, 0.27, 0.36], G + 0.05, -0.089, 0.06, 0.1); windows(k, [-0.36, -0.27, 0.27, 0.36], G + 0.21, -0.089, 0.06, 0.1); k.hip(0, G + 0.36, -0.24, 0.84, 0.16, 0.3, tiles("#8a4632"), 0.03);
  for (let i = 0; i < 4; i++) k.box(0, G, 0.01 - i * 0.018, 0.44, 0.014 * (i + 1), 0.03, "#cfc9ba"); for (const x of spread(6, 0.34)) k.cyl(x, G + 0.056, -0.055, 0.016, 0.28, "#e8e0cc", { r2: 0.013, n: 10 }); k.box(0, G + 0.336, -0.07, 0.42, 0.035, 0.1, "#e8e0cc"); k.at(0, G + 0.371, -0.09, Math.PI / 2, () => k.gable(0, 0, 0, 0.12, 0.09, 0.4, tiles("#8a4632"), "#d6c6a6", 0.015)); k.box(0, G + 0.056, -0.088, 0.1, 0.2, 0.006, "#5a3a24"); sign(k, "university", 0, G + 0.3365, -0.017, 0.28, 0.034);
  k.box(0.36, G, -0.4, 0.14, 0.78, 0.14, "#d6c6a6"); k.around(0.14, 0.14, () => k.picture(0, G + 0.64, 0.002, 0.1, 0.1, tex("clock"), 1.5), undefined, 0.36, -0.4); k.box(0.36, G + 0.78, -0.4, 0.17, 0.02, 0.17, "#e8e0cc"); k.hip(0.36, G + 0.8, -0.4, 0.14, 0.2, 0.14, metal("#5f7f74"), 0.02);
  k.box(-0.32, G, 0.24, 0.24, 0.24, 0.22, facade(P.fins, "#c9b48c", "#4f6470", 0.04, 0.24)); k.box(-0.32, G + 0.24, 0.24, 0.28, 0.02, 0.26, "#e8e0cc"); patch(k, 0, 0.26, 0.1, 0.42, paver("#c9c2ae")); patch(k, 0.1, 0.24, 0.7, 0.07, paver("#c9c2ae")); k.cyl(0, G, 0.24, 0.05, 0.02, "#d9d2c0", { n: 16 }); k.cyl(0, G + 0.02, 0.24, 0.012, 0.07, metal("#8a6f3a"), { n: 8 });
  for (const [x, z, s] of [[0.24, 0.4, 0.7], [0.4, 0.34, 0.85], [0.42, 0.04, 0.7], [-0.42, 0.42, 0.7], [-0.42, 0.02, 0.8]]) tree(k, x, z, s); crowd(k, 0.05, 0.26, 0.4, 0.2, 8);
};
// Courts and justice.
function portico(k: Kit, w: number, h: number, z: number, n: number, c: string, d = 0.12) { for (const x of spread(n, w - 0.06)) { k.cyl(x, G + 0.05, z, 0.021, h, c, { r2: 0.017, n: 12 }); k.fine(() => { k.box(x, G + 0.05, z, 0.05, 0.012, 0.05, c); k.box(x, G + h + 0.036, z, 0.05, 0.014, 0.05, c); }); } k.box(0, G + h + 0.05, z - d / 2 + 0.03, w, 0.045, d, c); }
export const court = (k: Kit) => {
  lot(k, paver("#c4beb0")); k.box(0, G, -0.16, 0.86, 0.05, 0.6, "#d3cdbf"); for (let i = 0; i < 4; i++) k.box(0, G, 0.24 - i * 0.022, 0.46, 0.0125 * (i + 1), 0.03, "#d3cdbf"); k.box(0, G + 0.05, -0.2, 0.8, 0.34, 0.42, "#ded8ca"); windows(k, [-0.34, 0.34], G + 0.12, 0.011, 0.08, 0.17); portico(k, 0.54, 0.29, 0.09, 6, "#ebe6da"); k.box(0, G + 0.05, 0.013, 0.1, 0.21, 0.008, "#5a3a24"); sign(k, "court", 0, G + 0.342, 0.123, 0.24, 0.036); k.at(0, G + 0.385, 0.02, Math.PI / 2, () => k.gable(0, 0, 0, 0.2, 0.11, 0.54, tiles("#7f4a35"), "#e4dfd2", 0.012)); k.hip(0, G + 0.39, -0.2, 0.8, 0.14, 0.42, tiles("#7f4a35"), 0.03);
  k.around(0.8, 0.42, () => windows(k, [-0.1, 0.1], G + 0.12, 0.002, 0.07, 0.16), [1, 3], 0, -0.2); flag(k, -0.38, 0.36, 0.5); tree(k, 0.4, 0.36, 0.95); hedge(k, -0.2, 0.42, 0.24, 0.05); hedge(k, 0.2, 0.42, 0.2, 0.05); person(k, 0.05, 0.3, "#2b2f33"); person(k, -0.05, 0.27, "#2b2f33"); shrine(k, 0.42, 0.14);
};
export const crimecourt = (k: Kit) => {
  lot(k, paver("#a9a59b")); k.box(0, G, -0.16, 0.8, 1.05, 0.46, facade(P.fins, "#a5a49c", "#3f4e57", 0.055, 0.15)); k.box(0, G, 0.078, 0.26, 1.1, 0.04, "#cbc7bb"); k.box(0, G + 0.3, 0.1, 0.13, 0.7, 0.006, glass("#5f7f92", 1)); k.box(0, G + 1.05, -0.16, 0.86, 0.05, 0.52, "#cbc7bb"); k.box(0, G + 0.2, 0.17, 0.5, 0.04, 0.22, "#cbc7bb"); for (const x of [-0.2, -0.07, 0.07, 0.2]) k.box(x, G, 0.25, 0.03, 0.2, 0.03, "#cbc7bb"); sign(k, "crimecourt", 0, G + 0.203, 0.287, 0.26, 0.036); for (let i = 0; i < 3; i++) k.box(0, G, 0.32 - i * 0.02, 0.44, 0.012 * (i + 1), 0.03, "#d3cdbf"); roofKit(k, G + 1.1, 0.8, 0.46, 0, -0.16); fence(k, "#5a5f62", 0.08, 0.36); flag(k, -0.38, 0.32, 0.6); truck(k, 0.36, 0.3, 0, "#30363a", "#4a5055", 0.26); person(k, -0.05, 0.38, "#2b2f33"); person(k, 0.08, 0.4, "#6b5a3a");
};
export const justicehub = (k: Kit) => {
  lot(k, lawn()); patch(k, 0, 0.26, 0.24, 0.44, paver()); k.box(0, G, -0.14, 0.72, 0.27, 0.42, "#ddd6c6"); k.box(0, G, -0.14, 0.74, 0.07, 0.44, "#8d6a4c"); k.hip(0, G + 0.27, -0.14, 0.72, 0.19, 0.42, tiles("#4a6688"), 0.06); windows(k, [-0.27, -0.15, 0.15, 0.27], G + 0.1, 0.071, 0.08, 0.1); k.box(0, G, 0.12, 0.22, 0.2, 0.1, "#ddd6c6"); k.at(0, G + 0.2, 0.14, Math.PI / 2, () => k.gable(0, 0, 0, 0.16, 0.09, 0.24, tiles("#4a6688"), "#ebe6da", 0.025)); k.box(0, G, 0.171, 0.09, 0.15, 0.006, "#5a3a24"); sign(k, "justicehub", 0, G + 0.158, 0.176, 0.2, 0.036);
  // Scales on a pedestal.
  k.cyl(-0.27, G, 0.3, 0.035, 0.05, cement, { n: 10 }); k.cyl(-0.27, G + 0.05, 0.3, 0.005, 0.13, metal("#c79a3e"), { n: 6 }); k.bar([-0.33, G + 0.17, 0.3], [-0.21, G + 0.17, 0.3], 0.004, metal("#c79a3e")); for (const x of [-0.33, -0.21]) { k.bar([x, G + 0.17, 0.3], [x, G + 0.12, 0.3], 0.0015, metal("#c79a3e"), 3); k.cyl(x, G + 0.11, 0.3, 0.012, 0.01, metal("#c79a3e"), { r2: 0.022, n: 10 }); } flag(k, 0.24, 0.32, 0.44); tree(k, 0.4, 0.34, 0.95); tree(k, -0.42, -0.38, 0.7); crowd(k, 0, 0.32, 0.14, 0.2, 4); hedge(k, -0.32, 0.44, 0.24, 0.04);
};
export const youth = (k: Kit) => {
  lot(k, lawn()); k.box(-0.16, G, -0.34, 0.6, 0.24, 0.24, "#d99a4e"); k.box(-0.16, G + 0.24, -0.34, 0.66, 0.02, 0.32, "#ece6d6"); windows(k, [-0.36, -0.24, -0.02, 0.08], G + 0.06, -0.219, 0.09, 0.12); sign(k, "youth", -0.16, G + 0.18, -0.212, 0.3, 0.055); ground(k, "court-floor", 0.18, 0.2, 0.56, 0.34); ground(k, "field", -0.31, 0.16, 0.28, 0.4);
  for (const s of [-1, 1]) { k.bar([0.18 + s * 0.27, G, 0.2], [0.18 + s * 0.27, G + 0.14, 0.2], 0.005, "#30363a"); k.box(0.18 + s * 0.255, G + 0.11, 0.2, 0.006, 0.05, 0.07, "#eceae3"); } for (let i = 0; i < 3; i++) k.box(0.36, G, -0.38 + i * 0.05, 0.22, 0.045 * (3 - i), 0.05, ["#4f8a86", "#c9c4b6", "#4f8a86"][i]); for (const [x, z] of [[-0.46, 0.42], [0.46, 0.44], [-0.46, -0.1]]) { k.cyl(x, G, z, 0.006, 0.42, steel, { n: 6 }); k.box(x, G + 0.41, z, 0.06, 0.03, 0.015, glow("#f4faff", 6)); } crowd(k, 0.18, 0.2, 0.4, 0.24, 6); crowd(k, -0.3, 0.16, 0.2, 0.3, 5); tree(k, -0.44, -0.4, 0.6);
};
export const probation = (k: Kit) => {
  lot(k, paver("#b5b0a4")); k.box(0, G, -0.16, 0.76, 0.5, 0.42, "#c5c9c6", "#8f8d86"); for (const y of [0.05, 0.21, 0.37]) windows(k, [-0.3, -0.18, 0.18, 0.3], G + y, 0.051, 0.085, 0.09); k.box(0, G, 0.06, 0.18, 0.56, 0.05, "#5f7488"); k.box(0, G + 0.2, 0.087, 0.1, 0.3, 0.005, glass("#6f93a6", 1)); k.box(0, G + 0.17, 0.16, 0.36, 0.016, 0.18, "#5f7488"); for (const x of [-0.16, 0.16]) k.cyl(x, G, 0.23, 0.01, 0.17, steel, { n: 7 }); sign(k, "probation", 0, G + 0.186, 0.252, 0.26, 0.05); roofKit(k, G + 0.5, 0.76, 0.42, 0, -0.16); flag(k, 0.38, 0.28, 0.46); for (const x of [-0.4, -0.34, -0.28, -0.22]) moto(k, x, 0.38, 0.2); car(k, 0.22, 0.38, Math.PI / 2); person(k, 0.03, 0.27); hedge(k, 0.2, 0.09, 0.3, 0.04); ac(k, 0.24, G + 0.16, 0.05);
};
export const prison = (k: Kit) => {
  lot(k, tar("#777a78")); const wall = "#a9a69b", h = 0.26; k.around(0.92, 0.92, (w, s) => { k.box(0, G, -0.015, w, h, 0.03, wall); k.fine(() => { for (let i = 0; i < 12; i++) k.bar([-w / 2 + (i * w) / 12, G + h + 0.012, -0.015], [-w / 2 + ((i + 1) * w) / 12, G + h + 0.03 - (i % 2) * 0.02, -0.015], 0.003, "#6e7478", 3); }); if (s === 0) { k.box(0, G, -0.03, 0.3, 0.34, 0.1, "#bdb9ad"); k.box(0, G, 0.021, 0.17, 0.2, 0.006, sheet("#4a5358")); sign(k, "prison", 0, G + 0.24, 0.028, 0.24, 0.05); } });
  k.box(0, G, -0.18, 0.6, 0.42, 0.2, "#bdb9ad", "#8f8d86"); for (const y of [0.06, 0.18, 0.3]) for (const x of spread(7, 0.5)) k.win(x, G + y, -0.079, 0.035, 0.05, "#8f8d86", "#30383d"); k.box(0.22, G, 0.1, 0.16, 0.3, 0.38, "#bdb9ad", "#8f8d86"); k.at(0.14, 0, 0.1, -Math.PI / 2, () => { for (const y of [0.06, 0.18]) for (const x of spread(4, 0.28)) k.win(x, G + y, 0.001, 0.035, 0.05, "#8f8d86", "#30383d"); }); patch(k, -0.16, 0.12, 0.34, 0.3, { c: "#9a9a76", p: P.grass });
  for (const [x, z] of [[-0.43, -0.43], [0.43, -0.43], [-0.43, 0.43], [0.43, 0.43]]) { k.cyl(x, G, z, 0.045, 0.4, "#b5b1a5", { n: 8 }); k.cyl(x, G + 0.4, z, 0.07, 0.07, glass("#5a7280", 1), { n: 8 }); k.cyl(x, G + 0.47, z, 0.085, 0.04, "#5a6a70", { r2: 0.015, n: 8 }); k.ball(x, G + 0.52, z, 0.01, glow("#fff1c8", 6), 1, 6); }
};
export const jobcenter = (k: Kit) => {
  lot(k, paver("#b0a999")); k.box(0, G, -0.16, 0.84, 0.28, 0.46, "#d2c6b0"); k.gable(0, G + 0.28, -0.16, 0.84, 0.12, 0.46, sheet("#b0683a"), "#c9bca3", 0.03); for (const x of [-0.28, 0, 0.28]) { k.box(x, G, 0.072, 0.23, 0.2, 0.008, "#3a3530"); k.picture(x, G + 0.004, 0.0766, 0.215, 0.185, tex("in-dark"), 1.4); } sign(k, "jobcenter", 0, G + 0.212, 0.08, 0.36, 0.06); k.box(-0.28, G, 0.22, 0.17, 0.045, 0.08, wood()); k.box(-0.24, G + 0.045, 0.22, 0.05, 0.035, 0.05, "#3f6f95"); k.box(0.02, G, 0.22, 0.15, 0.045, 0.07, metal()); k.cyl(0.02, G + 0.045, 0.22, 0.025, 0.04, "#c98a2b", { n: 8 }); k.fine(() => { for (let i = 0; i < 4; i++) k.box(0.3, G + i * 0.014, 0.26, 0.24, 0.012, 0.07, wood("#b3895a")); }); person(k, -0.28, 0.29, "#d9772b"); person(k, 0.02, 0.29, "#d9772b"); person(k, 0.16, 0.24, "#d9772b"); truck(k, 0.18, 0.41, Math.PI / 2, "#c98a2b", wood(), 0.26); tree(k, -0.42, 0.4, 0.8);
};
