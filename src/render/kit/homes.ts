import { Kit, P, brick, facade, glass, glow, lawn, metal, paver, rounded, sheet, thatch, tiles, wood, type Paint } from "./builder";
import { G, ac, bush, car, cart, crowd, fence, flag, hedge, lamp, lot, moto, palm, patch, person, pot, rail, roofKit, shrine, sign, table, tank, tree } from "./parts";
import { tex } from "./atlas";
// Homes, shops and malls.
type Draw = (k: Kit) => void;
const plaster = ["#d9cdb6", "#c9c4b8", "#cdb79c", "#b9c1bd", "#d8c4a4", "#bfae9a"];

// Row of glass doors with an interior picture behind and a dark frame.
function front(k: Kit, pic: string, x: number, y: number, z: number, w: number, h: number, g = 1.5) {
  k.box(x, y, z - 0.004, w + 0.012, h + 0.008, 0.006, "#2b3034");
  k.picture(x, y, z + 0.001, w, h, tex(pic), g);
}
function awning(k: Kit, x: number, y: number, z: number, w: number, d: number, a: string, b: string, n = 8) {
  for (let i = 0; i < n; i++) {
    const x0 = x - w / 2 + (i * w) / n, x1 = x0 + w / n, c = i % 2 ? a : b;
    k.quad([x0, y - 0.045, z + d], [x1, y - 0.045, z + d], [x1, y, z], [x0, y, z], c);
    k.quad([x1, y - 0.047, z + d], [x0, y - 0.047, z + d], [x0, y - 0.002, z], [x1, y - 0.002, z], c);
    k.quad([x0, y - 0.063, z + d + 0.001], [x1, y - 0.063, z + d + 0.001], [x1, y - 0.045, z + d], [x0, y - 0.045, z + d], c);
  }
}
// The 24-hour store at the foot of a shophouse block: lit shelves, striped sign, motorbikes, cart.
export const minimart: Draw = (k) => {
  lot(k, paver("#8d8a84"));
  const wall = "#555b61", F = 0.2, H = 0.31;
  k.box(0, G, -0.12, 0.96, H, 0.64, "#c8c9c4");
  k.box(0, G + H, -0.12, 0.96, 0.44, 0.64, wall, "#8b8a84");
  // Glass front between white pillars.
  front(k, "store", -0.13, G + 0.008, F + 0.004, 0.68, 0.225, 1.7);
  for (const x of [-0.47, -0.13, 0.225]) k.box(x, G, F + 0.012, 0.036, 0.24, 0.03, "#eceae3");
  k.box(0.355, G, F + 0.004, 0.22, 0.24, 0.012, "#3a3029");
  k.picture(0.355, G + 0.01, F + 0.0115, 0.2, 0.205, tex("in-food"), 1.2);
  // Corrugated canopy with tube lights, then the lit sign band on a steel frame.
  k.tilt(0, G + 0.245, F + 0.005, 0.16, 0, () => k.box(-0.02, 0, 0.06, 0.94, 0.05, 0.13, sheet("#b5b8ae")));
  for (const x of [-0.38, -0.14, 0.1]) k.box(x, G + 0.238, F + 0.05, 0.17, 0.007, 0.009, glow("#f4faff", 5));
  k.box(-0.1, G + 0.335, F + 0.085, 0.75, 0.115, 0.03, "#2b3034");
  for (const [i, n] of ["stripes", "martlogo", "stripes"].entries()) k.picture([-0.35, -0.1, 0.15][i], G + 0.34, F + 0.1012, [0.24, 0.255, 0.24][i], 0.105, tex(n), 2.4);
  k.fine(() => {
    for (let i = 0; i < 9; i++) k.bar([-0.46 + i * 0.09, G + 0.3, F + 0.02], [-0.42 + i * 0.09, G + 0.345, F + 0.08], 0.003, "#25282b", 4);
    k.box(0.05, G + 0.005, F + 0.028, 0.055, 0.15, 0.03, "#33241d");
    k.picture(0.05, G + 0.008, F + 0.0438, 0.05, 0.142, tex("poster"), 1);
    k.box(-0.4, G, F + 0.03, 0.056, 0.13, 0.04, "#c4661a");
    k.picture(-0.4, G + 0.002, F + 0.0508, 0.054, 0.125, tex("atm"), 1.2);
    k.picture(-0.36, G + 0.215, F + 0.128, 0.2, 0.052, tex("banner"), 1);
    k.at(0.19, G + 0.18, F + 0.04, 0, () => k.cyl(0, 0, 0, 0.001, 0.001, "#222"));
    k.box(0.205, G + 0.16, F + 0.035, 0.055, 0.055, 0.008, "#33241d");
    k.picture(0.205, G + 0.165, F + 0.0395, 0.045, 0.045, tex("clock"), 1.4);
  });
  // Upper floors: windows, air conditioners, pipes and cables.
  for (const y of [0.46, 0.63]) for (const x of [-0.36, -0.12, 0.12, 0.36]) k.win(x, G + y - 0.03, F, 0.13, 0.085, "#7c8388", "#39464f");
  for (const [x, y] of [[-0.24, 0.42], [-0.02, 0.6], [0.24, 0.42], [0.24, 0.6]]) ac(k, x, G + y, F);
  k.fine(() => {
    k.box(0.47, G + 0.1, F + 0.008, 0.012, 0.6, 0.012, "#8a8f92");
    for (let i = 0; i < 4; i++) k.wire([-0.49, G + 0.5 + i * 0.012, F + 0.15], [0.49, G + 0.46 + i * 0.014, F + 0.15], 0.02 + i * 0.008);
    k.box(0.4, G + 0.4, F + 0.15, 0.03, 0.045, 0.02, "#23272a");
  });
  roofKit(k, G + H + 0.44, 0.96, 0.64, 0, -0.12);
  for (const [i, x] of [-0.4, -0.33, -0.25, -0.17, 0.02, 0.09].entries()) moto(k, x, 0.4, 0.25 + (i % 3) * 0.08, ["#a62a24", "#24508a", "#b8bcc0", "#a62a24", "#24508a", "#26292c"][i]);
  cart(k, 0.35, 0.36);
  person(k, -0.08, 0.3);
  person(k, 0.18, 0.32);
};
// Detached homes: timber house on stilts, brick-and-timber house, modern suburban house.
export const home1: Draw = (k) => {
  lot(k, lawn("#6f8f4a"), "#8b7a5c");
  if (k.v === 0) {
    const w = wood("#80502f"), H = 0.17;
    for (const x of [-0.22, 0, 0.22]) for (const z of [-0.24, -0.02, 0.15]) k.cyl(x, G, z, 0.013, H, "#8d8578", { n: 6 });
    k.box(0, G + H, -0.05, 0.54, 0.018, 0.48, wood("#5f3f27"));
    k.box(-0.02, G + H + 0.018, -0.11, 0.46, 0.17, 0.32, w);
    k.gable(-0.02, G + H + 0.188, -0.09, 0.5, 0.17, 0.42, tiles("#8f4a30"), wood("#95603a"), 0.05);
    // Front veranda under a lower roof.
    k.quad([-0.31, G + H + 0.125, 0.26], [0.27, G + H + 0.125, 0.26], [0.27, G + H + 0.2, 0.06], [-0.31, G + H + 0.2, 0.06], tiles("#9a5236"), 0.58, 0.21);
    k.quad([0.27, G + H + 0.12, 0.26], [-0.31, G + H + 0.12, 0.26], [-0.31, G + H + 0.195, 0.06], [0.27, G + H + 0.195, 0.06], "#5d4431");
    for (const x of [-0.26, 0, 0.23]) k.box(x, G + H + 0.018, 0.17, 0.014, 0.12, 0.014, "#6d4a2f");
    rail(k, -0.26, 0.18, 0.08, 0.18, G + H + 0.018, 0.05, wood("#6d4a2f"));
    k.box(-0.02, G + H + 0.02, 0.052, 0.09, 0.14, 0.008, "#3a281b");
    for (const x of [-0.17, 0.13]) k.win(x, G + H + 0.075, 0.051, 0.1, 0.08, "#c9a878", "#59503f");
    k.around(0.46, 0.32, (_, s) => { if (s % 2) k.win(0, G + H + 0.075, 0.002, 0.12, 0.075, "#c9a878", "#59503f"); }, [1, 3], -0.02, -0.11);
    for (let i = 0; i < 6; i++) k.box(0.16, G + i * 0.029, 0.33 - i * 0.026, 0.1, 0.01, 0.034, wood("#7a5233"));
    k.fine(() => { moto(k, -0.12, -0.02, 1.2); k.cyl(0.3, G, 0.08, 0.035, 0.07, "#8a4a32", { r2: 0.028, n: 10 }); k.cyl(0.36, G, 0.02, 0.03, 0.06, "#8a4a32", { r2: 0.024, n: 10 }); person(k, -0.12, 0.13, undefined, G + H + 0.018); });
    patch(k, 0.16, 0.41, 0.12, 0.15, "#b7a27a");
  } else if (k.v === 1) {
    k.box(0, G, -0.1, 0.56, 0.19, 0.42, brick("#a8694d"));
    k.box(0, G + 0.19, -0.1, 0.6, 0.012, 0.46, "#d8cfbb");
    k.box(0, G + 0.202, -0.1, 0.56, 0.17, 0.42, wood("#9c7146"));
    k.hip(0, G + 0.372, -0.1, 0.56, 0.17, 0.42, tiles("#5f6f66"), 0.06);
    k.box(-0.05, G + 0.19, 0.15, 0.4, 0.012, 0.1, "#d8cfbb");
    rail(k, -0.25, 0.195, 0.15, 0.195, G + 0.2, 0.045, "#e8e0cc");
    for (const x of [-0.24, 0.14]) k.box(x, G, 0.185, 0.02, 0.19, 0.02, "#d8cfbb");
    for (const x of [-0.18, 0.02, 0.2]) k.win(x, G + 0.25, 0.111, 0.09, 0.085, "#e8dcc2", "#4f5b5c");
    for (const x of [-0.18, 0.2]) k.win(x, G + 0.06, 0.111, 0.1, 0.09, "#e8dcc2", "#4f5b5c");
    k.box(0.02, G, 0.112, 0.08, 0.15, 0.01, "#6b3f25");
    k.around(0.56, 0.42, () => { for (const y of [0.06, 0.25]) for (const x of [-0.1, 0.1]) k.win(x, G + y, 0.002, 0.08, 0.08, "#e8dcc2", "#4f5b5c"); }, [1, 3], 0, -0.1);
    k.at(0.28, 0, 0.14, Math.PI / 2, () => ac(k, 0.1, G + 0.12, 0));
    car(k, -0.34, 0.27, 0, undefined, "pickup");
    patch(k, 0.02, 0.32, 0.08, 0.3, paver("#c3b89f"));
  } else {
    k.box(-0.08, G, -0.12, 0.46, 0.19, 0.42, "#e4ded0");
    k.box(-0.04, G + 0.2, -0.14, 0.54, 0.18, 0.4, "#d9d3c6");
    k.box(-0.04, G + 0.19, -0.13, 0.57, 0.014, 0.45, "#8f8b83");
    k.gable(-0.04, G + 0.38, -0.14, 0.54, 0.13, 0.4, tiles("#5b5f63"), "#d9d3c6", 0.05);
    k.box(-0.18, G + 0.2, 0.063, 0.18, 0.18, 0.014, wood("#94643e"));
    k.win(-0.18, G + 0.235, 0.0705, 0.12, 0.1, "#30363a");
    k.win(0.1, G + 0.24, 0.061, 0.16, 0.09, "#30363a");
    k.win(-0.18, G + 0.03, 0.091, 0.18, 0.13, "#30363a");
    k.box(0.03, G, 0.093, 0.07, 0.15, 0.01, "#5a3a24");
    // Carport.
    k.box(0.31, G + 0.185, 0, 0.24, 0.014, 0.42, "#6f7478");
    for (const z of [-0.18, 0.19]) k.box(0.42, G, z, 0.014, 0.185, 0.014, "#6f7478");
    car(k, 0.31, 0.05, 0);
    patch(k, 0.31, 0.2, 0.2, 0.56, paver("#b0aba0"));
    patch(k, 0.03, 0.29, 0.07, 0.38, paver("#cbc4b4"));
  }
  fence(k, k.v === 0 ? wood("#8b6a46") : "#d4ccba", k.v === 0 ? 0.045 : 0.06, k.v === 1 ? 0.34 : 0.3);
  if (k.v === 0) { palm(k, 0.36, -0.32, 1.15); tree(k, -0.36, -0.33, 1.05); bush(k, -0.38, 0.36); shrine(k, -0.38, 0.2); }
  else { tree(k, k.v === 1 ? 0.38 : -0.38, k.v === 1 ? 0.3 : 0.32, 0.95); tree(k, 0.38, -0.38, 0.8); for (const x of [-0.42, -0.34, -0.26]) bush(k, x + (k.v === 1 ? 0.6 : 0.06), 0.42, 0.03); }
};
// Townhouse rows: three narrow homes side by side with porches and gates.
export const home2: Draw = (k) => {
  lot(k, paver("#a9a294"));
  const sets = [["#d8c9ab", "#cdbb98", "#d8c9ab"], ["#c9ced0", "#d9dcda", "#b9c0c2"], ["#c98f6e", "#d8b08d", "#c07f60"]][k.v], roof = ["#93482f", "#4f5a63", "#7a3f2f"][k.v], W = 0.317;
  for (const i of [-1, 0, 1]) {
    const x = i * W, c = sets[i + 1], tall = k.v === 2 ? 0.56 : 0.4;
    k.box(x, G, -0.15, W, tall, 0.6, c);
    k.box(x + W / 2, G, -0.13, 0.014, tall + 0.02, 0.66, "#efe9dc");
    k.box(x, G + 0.195, 0.19, W - 0.02, 0.012, 0.1, "#e9e3d5");
    rail(k, x - W / 2 + 0.03, 0.235, x + W / 2 - 0.03, 0.235, G + 0.207, 0.045, k.v === 1 ? glass("#9db4bb") : "#4a4f52");
    for (let f = 1; f < (k.v === 2 ? 3 : 2); f++) {
      k.win(x - 0.05, G + 0.045 + f * 0.19, 0.151, 0.13, 0.11, "#f1ece0");
      ac(k, x + 0.09, G + 0.06 + f * 0.19, 0.15);
    }
    k.win(x + 0.055, G + 0.02, 0.151, 0.1, 0.12, "#f1ece0");
    k.box(x - 0.08, G, 0.152, 0.065, 0.145, 0.01, ["#6d4328", "#3f4a52", "#7a5233"][k.v]);
    // Porch roof, gate and what each family keeps in front.
    if (k.v !== 1) k.tilt(x, G + 0.175, 0.2, 0.1, 0, () => k.box(0, 0, 0.09, W - 0.03, 0.008, 0.19, sheet(k.v ? "#7d8a8c" : "#a7a99f")));
    k.fine(() => {
      for (let q = 0; q < 9; q++) k.box(x - W / 2 + 0.035 + q * 0.031, G, 0.455, 0.005, 0.07, 0.005, "#7a3f2f");
      k.box(x, G + 0.066, 0.455, W - 0.05, 0.006, 0.006, "#7a3f2f");
      k.box(x + W / 2 - 0.01, G, 0.455, 0.022, 0.085, 0.022, "#efe9dc");
      pot(k, x - 0.12, 0.41);
      if (i !== 0) pot(k, x + 0.11, 0.42);
      if (k.v === 1) for (let q = 0; q < 4; q++) k.box(x - 0.1 + q * 0.066, G + 0.38, 0.16, 0.016, 0.05, 0.01, wood("#8b5e3a"));
    });
    if ((i + k.v) % 2 === 0) car(k, x + 0.02, 0.325, 0);
    else moto(k, x + 0.05, 0.33, 0.4);
    if (k.v === 2) { k.box(x, G + tall, -0.15, W, 0.02, 0.62, "#e4dccb"); tank(k, x, G + tall + 0.02, -0.3, 0.032, 0.06); k.box(x, G + tall + 0.02, 0.06, W - 0.06, 0.006, 0.18, sheet("#6f8a7a")); for (const s of [-1, 1]) k.box(x + s * 0.12, G + tall, 0.13, 0.008, 0.02, 0.008, "#555"); }
  }
  if (k.v < 2) k.gable(0, G + 0.4, -0.15, 0.95, 0.15, 0.6, tiles(roof), sets[0], 0.04);
  if (k.v === 0) for (const i of [-1, 0, 1]) k.at(i * W, G + 0.4, 0.12, Math.PI / 2, () => k.gable(0, 0, 0, 0.16, 0.09, 0.22, tiles(roof), "#efe6d2", 0.02));
};
// Shophouse, four storeys with a shop on the ground floor. Weathered, as on the old streets.
function shophouse(k: Kit, x: number, w: number, floors: number, tone: string, shop: number, style: number, zf = 0.24, named = false) {
  const d = 0.7, z = zf - d / 2, f = 0.185, g0 = 0.215, H = g0 + floors * f, W2 = w / 2;
  k.box(x, G, z, w, H, d, tone, "#8f8d86");
  for (const s of [-1, 1]) k.box(x + s * (W2 - 0.008), G, zf + 0.006, 0.02, H + 0.03, 0.03, tone);
  if (shop % 5 === 4) front(k, "shutter", x, G + 0.004, zf + 0.004, w - 0.05, 0.165, 0);
  else front(k, ["in-food", "in-gold", "in-shelf", "in-dark"][shop % 4], x, G + 0.004, zf + 0.004, w - 0.05, 0.165, 1.5);
  const tones = [["#2f6f4a", "#e8e0c8"], ["#a63a2c", "#efe6cf"], ["#2f5f8f", "#e8e4d8"], ["#c98a2b", "#f1e8d2"]][shop % 4];
  awning(k, x, G + 0.2, zf + 0.01, w - 0.03, 0.11, tones[0], tones[1], k.rich ? 8 : 4);
  if (shop >= 0 && !named) sign(k, "shop" + (shop % 8), x, G + 0.205, zf + 0.03, w - 0.05, Math.min(0.075, (w - 0.05) * 0.24));
  for (let i = 0; i < floors; i++) {
    const y = G + g0 + i * f;
    if (i) k.box(x, y - 0.006, zf + 0.012, w, 0.012, 0.028, "#d6cfbf");
    if (style === 0) {
      // Tall louvred windows under a hood.
      for (const q of w > 0.4 ? [-0.28, 0, 0.28] : [-0.2, 0.2]) { k.win(x + q * w, y + 0.05, zf + 0.001, w * 0.2, 0.09, "#6f8f86", "#3d4f52"); k.fine(() => k.box(x + q * w, y + 0.146, zf + 0.02, w * 0.25, 0.008, 0.04, "#d6cfbf")); }
    } else if (style === 1) {
      // Balcony with a steel cage and washing.
      k.box(x, y, zf + 0.04, w - 0.05, 0.01, 0.08, "#c4bdad");
      k.win(x - w * 0.18, y + 0.02, zf + 0.001, w * 0.26, 0.125, "#d8d2c4", "#3f4c50");
      k.win(x + w * 0.2, y + 0.05, zf + 0.001, w * 0.26, 0.09, "#d8d2c4", "#3f4c50");
      rail(k, x - W2 + 0.035, zf + 0.078, x + W2 - 0.035, zf + 0.078, y + 0.01, 0.05, "#5c6569");
      k.fine(() => { for (let q = 0; q < 3; q++) k.box(x - w * 0.2 + q * 0.05, y + 0.085, zf + 0.06, 0.034, 0.045, 0.004, k.pick(["#d8d8d0", "#b5564a", "#5d84a3", "#d3b05c"])); });
    } else {
      k.box(x, y + 0.04, zf + 0.004, w - 0.05, 0.1, 0.012, "#4a5257");
      for (let q = 0; q < 4; q++) k.win(x - w * 0.33 + (q * w * 0.66) / 3, y + 0.05, zf + 0.0115, w * 0.17, 0.08, "#bfc3c2", "#40525b");
    }
    if ((i + shop) % 2 === 0) ac(k, x + w * (style === 1 ? 0.02 : 0.36), y + 0.015, zf + (style === 1 ? 0 : 0.006), 0.9);
  }
  k.box(x, G + H, zf - 0.004, w, 0.045, 0.02, tone);
  k.fine(() => {
    k.box(x + W2 - 0.03, G + 0.24, zf + 0.055, 0.012, 0.2, 0.066, "#30363a");
    k.at(x + W2 - 0.037, G + 0.245, zf + 0.055, -Math.PI / 2, () => k.picture(0, 0, 0, 0.06, 0.19, tex("hang" + (shop % 8)), 1.6));
    k.at(x + W2 - 0.023, G + 0.245, zf + 0.055, Math.PI / 2, () => k.picture(0, 0, 0, 0.06, 0.19, tex("hang" + (shop % 8)), 1.6));
  });
  return G + H;
}
function streetLife(k: Kit, seed = 0) {
  k.fine(() => { for (let i = 0; i < 4; i++) k.wire([-0.49, G + 0.42 + i * 0.013, 0.42], [0.49, G + 0.4 + i * 0.013, 0.42], 0.02 + i * 0.009); });
  if (seed % 3 !== 1) cart(k, 0.3, 0.41, 0, seed % 2 ? "#b8332b" : "#e2c22f", seed % 2 ? "#efe6cf" : "#2f7d46");
  else { table(k, 0.25, 0.42); table(k, 0.36, 0.42, "#b8332b"); person(k, 0.31, 0.44); }
  moto(k, -0.36, 0.41, 0.3);
  moto(k, -0.28, 0.41, 0.35);
  person(k, -0.05, 0.42);
  person(k, 0.12, 0.39);
}
export const home3: Draw = (k) => {
  lot(k, paver("#9d978b"));
  const n = k.v === 2 ? 3 : 2, w = 0.96 / n;
  for (let i = 0; i < n; i++) {
    const x = -0.48 + w * (i + 0.5), fl = 3 + ((i + k.v) % 2), top = shophouse(k, x, w, fl, plaster[(k.v * 2 + i) % 6], k.v * 3 + i, (k.v + i) % 3, 0.24, i === 0);
    if (i % 2 === 0) { tank(k, x - 0.05, top, -0.2); k.box(x + 0.09, top, -0.32, 0.12, 0.1, 0.14, plaster[(k.v + i) % 6]); }
    else { k.box(x, top + 0.09, -0.12, w * 0.7, 0.006, 0.3, sheet("#7b8a83")); for (const a of [-1, 1]) for (const b of [-0.25, 0.01]) k.box(x + a * w * 0.32, top, b, 0.008, 0.09, 0.008, "#666c6f"); pot(k, x - 0.08, 0.12, top); }
  }
  streetLife(k, k.v);
};
// Small shops: grocery, old two-storey shop, noodle shop with an open front.
export const shop: Draw = (k) => {
  lot(k, paver("#a39d90"));
  if (k.v === 0) {
    k.box(0, G, -0.1, 0.92, 0.25, 0.66, "#d8cfbb", "#96938a");
    front(k, "in-shelf", -0.14, G + 0.005, 0.235, 0.58, 0.18);
    front(k, "shutter", 0.3, G + 0.005, 0.235, 0.24, 0.18, 0);
    awning(k, 0, G + 0.235, 0.24, 0.92, 0.13, "#2f6f4a", "#ece4cd", 12);
    k.box(0, G + 0.25, 0.22, 0.92, 0.12, 0.02, "#d8cfbb");
    roofKit(k, G + 0.25, 0.92, 0.62, 0, -0.12);
    k.fine(() => { for (let i = 0; i < 9; i++) k.box(-0.38 + i * 0.055, G, 0.29, 0.045, 0.035, 0.05, wood("#b3895a")); for (let i = 0; i < 27; i++) k.ball(-0.392 + (i % 9) * 0.055 + (i % 2) * 0.018, G + 0.04, 0.275 + Math.floor(i / 9) * 0.014, 0.0095, ["#d98a1f", "#b5342a", "#7fa03a", "#e2c22f"][Math.floor((i % 9) / 2) % 4], 1, 5); });
  } else if (k.v === 1) {
    for (const i of [-1, 1]) shophouse(k, i * 0.24, 0.48, 1, i < 0 ? "#b8c4bb" : "#d9c3a0", i < 0 ? 1 : 2, 0, 0.24, i < 0);
    k.gable(0, G + 0.44, -0.11, 0.96, 0.13, 0.7, tiles("#8f4a30"), "#c4bda9", 0.02);
  } else {
    k.box(0, G, -0.16, 0.9, 0.2, 0.54, "#c9b28e");
    k.box(0, G + 0.012, 0.115, 0.8, 0.19, 0.004, "#2c2520");
    k.picture(0, G + 0.012, 0.118, 0.78, 0.185, tex("in-food"), 1.5);
    k.tilt(0, G + 0.27, -0.44, 0.09, 0, () => k.box(0, 0, 0.36, 0.98, 0.012, 0.78, sheet("#9a5a42")));
    for (const x of [-0.45, 0.45]) k.box(x, G, 0.3, 0.014, 0.205, 0.014, "#5d6468");
    k.fine(() => { for (const x of [-0.3, 0.02, 0.28]) k.box(x, G + 0.19, 0.2, 0.14, 0.006, 0.008, glow("#f4faff", 5)); });
    for (const [x, z] of [[-0.3, 0.22], [-0.12, 0.24], [0.06, 0.22]]) { table(k, x, z); person(k, x + 0.045, z); }
    k.box(0.32, G, 0.24, 0.17, 0.075, 0.07, metal());
    k.box(0.32, G + 0.075, 0.25, 0.15, 0.06, 0.045, glass("#9fb3b6", 0.7));
    k.cyl(0.42, G, 0.17, 0.03, 0.085, metal("#c5c9c9"));
    person(k, 0.3, 0.18, "#d8d4c8");
  }
  if (k.v < 2) streetLife(k, k.v + 1);
  else { moto(k, -0.4, 0.42, 0.4); moto(k, -0.32, 0.42, 0.4); person(k, 0.1, 0.42); }
};
// City-owned rentals.
export const rowhouse: Draw = (k) => {
  lot(k, paver("#a39d90"));
  for (const i of [-1, 0, 1]) { const top = shophouse(k, i * 0.32, 0.32, 2, ["#c9826a", "#d8bf8a", "#8fa9a0"][i + 1], i + 4 + k.v, 0); k.box(i * 0.32, top + 0.045, 0.236, 0.14, 0.05, 0.022, ["#c9826a", "#d8bf8a", "#8fa9a0"][i + 1]); tank(k, i * 0.32, top, -0.3, 0.03, 0.055); }
  k.gable(0, G + 0.585, -0.12, 0.94, 0.09, 0.6, tiles("#87452e"), "#c4bda9", 0);
  streetLife(k, 2 + k.v);
};
// Slab block: apartments with real balconies.
function slab(k: Kit, x: number, z: number, w: number, d: number, floors: number, wall: string, trim: string, y0 = G, f = 0.15, bays = 5) {
  k.box(x, y0, z, w, floors * f, d, wall, "#93918a");
  for (const s of [0, Math.PI])
    k.at(x, 0, z, s, () => {
      for (let i = 0; i < floors; i++) {
        const y = y0 + i * f;
        k.box(0, y - 0.004, d / 2 + 0.03, w, 0.01, 0.06, trim);
        k.box(0, y + 0.006, d / 2 + 0.057, w, 0.04, 0.006, i % 2 ? trim : wall);
        for (let b = 0; b < bays; b++) {
          const q = -w / 2 + (w / bays) * (b + 0.5);
          k.win(q - 0.02, y + 0.02, d / 2 + 0.001, w / bays / 2, 0.1, "#d6d0c2", "#3f4f57");
          if (k.rich && (b * 3 + i) % 4 === 0) ac(k, q + w / bays / 3.2, y + 0.05, d / 2, 0.8);
          k.fine(() => { if ((b + i * 2) % 5 === 1) k.box(q, y + 0.05, d / 2 + 0.05, 0.04, 0.045, 0.004, k.pick(["#d8d8d0", "#b5564a", "#5d84a3", "#d3b05c"])); });
        }
      }
      for (let b = 0; b <= bays; b++) k.box(-w / 2 + (w / bays) * b, y0, d / 2 + 0.03, 0.008, floors * f, 0.058, wall);
    });
  k.around(w, d, () => { for (let i = 0; i < floors; i++) k.win(0, y0 + i * f + 0.04, 0.002, 0.07, 0.07, "#d6d0c2", "#3f4f57"); }, [1, 3], x, z);
}
// Drawn over a 2 x 2 lot whose centre is this model's origin.
export const flat: Draw = (k) => {
  k.box(0, 0, 0, 1.96, G, 1.96, "#a7a398", lawn("#6f8f4a"));
  patch(k, 0, 0.62, 1.9, 0.62, tarred());
  slab(k, 0, -0.22, 1.5, 0.62, 5, ["#d9cfba", "#c9cfcd", "#d6bfa3"][k.v], "#a98b68", G + 0.02, 0.27, 7);
  k.box(0, G + 1.37, -0.22, 1.56, 0.03, 0.7, "#b7b0a1");
  roofKit(k, G + 1.4, 1.5, 0.62, 0, -0.22);
  k.box(0, G, 0.2, 0.34, 0.2, 0.14, "#e8e1d1");
  k.box(0, G, 0.272, 0.2, 0.17, 0.004, glass("#5d7f92", 1));
  for (let i = 0; i < 6; i++) if (i !== 2) car(k, -0.8 + i * 0.32, 0.72, 0);
  for (const x of [-0.85, 0.85]) { tree(k, x, 0.15, 1.7); tree(k, x, -0.75, 1.6); }
  for (const x of [-0.4, 0, 0.45]) tree(k, x, -0.82, 1.3);
  hedge(k, 0, 0.93, 1.5, 0.05);
};
const tarred = (): Paint => ({ c: "#5a5e60", p: P.asphalt, r: 0.95 });
export const socialflat: Draw = (k) => {
  lot(k, paver("#a9a59a"));
  const c = [["#d8cdb8", "#8fa58f"], ["#d9c2a6", "#b5694a"], ["#c5ccd0", "#5d7f9c"]][k.v];
  slab(k, 0, -0.12, 0.86, 0.4, 11, c[0], c[1], G, 0.15, 6);
  k.box(-0.38, G, -0.12, 0.13, 1.82, 0.44, c[1]);
  k.box(0, G + 1.65, -0.12, 0.9, 0.02, 0.46, "#b7b0a1");
  roofKit(k, G + 1.67, 0.8, 0.38, 0.04, -0.12);
  k.box(0, G, 0.17, 0.3, 0.1, 0.12, "#e8e1d1");
  tree(k, -0.36, 0.34, 1.05); tree(k, 0.38, 0.36, 0.9);
  for (let i = 0; i < 4; i++) moto(k, -0.06 + i * 0.07, 0.4, 0.2);
  crowd(k, 0.1, 0.3, 0.3, 0.1, 3);
};
export const hostel: Draw = (k) => {
  lot(k, paver("#a9a294"));
  k.box(0, G, -0.12, 0.86, 0.66, 0.56, ["#c99a3a", "#4f8a86", "#b5654a"][k.v], "#8f8d86");
  front(k, "in-food", -0.12, G + 0.005, 0.166, 0.5, 0.17);
  for (const y of [0.24, 0.45]) for (const x of [-0.32, -0.11, 0.11, 0.32]) { k.win(x, G + y, 0.161, 0.12, 0.13, "#f1ece0"); k.fine(() => { k.box(x, G + y - 0.02, 0.185, 0.14, 0.012, 0.05, "#efe6cf"); for (const q of [-0.04, 0, 0.04]) bush(k, x + q, 0.19, 0.02, G + y - 0.012); }); }
  awning(k, -0.12, G + 0.205, 0.165, 0.54, 0.12, "#30363b", "#efe6cf", 8);
  sign(k, "hostel", 0.28, G + 0.18, 0.18, 0.24);
  k.box(0.28, G, 0.166, 0.1, 0.16, 0.01, "#4a2f1f");
  // Roof terrace with string lights.
  rail(k, -0.42, 0.15, 0.42, 0.15, G + 0.66, 0.06);
  k.box(0.2, G + 0.66, -0.26, 0.36, 0.12, 0.24, "#e8dfca");
  for (const x of [-0.28, -0.05]) k.at(0, 0.66, 0, 0, () => table(k, x, 0.02, "#c98a2b"));
  k.fine(() => { for (let i = 0; i < 12; i++) k.ball(-0.4 + i * 0.07, G + 0.8 - 0.03 * Math.sin((i / 11) * 3.14), 0.12, 0.007, glow("#ffd27a", 6), 1, 5); k.wire([-0.42, G + 0.8, 0.12], [0.42, G + 0.8, 0.12], 0.03); });
  tree(k, 0.4, 0.38, 0.85); crowd(k, 0, 0.36, 0.5, 0.12, 5); moto(k, -0.4, 0.38, 0.2);
};
export const parking: Draw = (k) => {
  lot(k, tarred(), "#a7a398");
  for (let f = 0; f < 5; f++) {
    const y = G + f * 0.17;
    if (f) k.box(0, y, -0.06, 0.92, 0.022, 0.78, "#b9b6ac");
    if (f) k.around(0.92, 0.78, (w) => k.box(0, y + 0.022, -0.006, w, 0.045, 0.012, "#cfcabd"), undefined, 0, -0.06);
    for (const x of [-0.44, -0.15, 0.15, 0.44]) for (const z of [-0.42, 0.3]) k.box(x, y, z, 0.034, 0.17, 0.034, "#a9a69c");
    for (let i = 0; i < 6; i++) if ((i * 7 + f * 3 + k.v) % 4) car(k, -0.36 + i * 0.145, 0.16, 0, undefined, "car", y + (f ? 0.022 : 0));
  }
  k.cyl(0.36, G, -0.32, 0.15, 0.92, "#c4c0b4", { n: 18 });
  k.around(0.92, 0.78, (w) => k.box(0, G + 0.85, -0.006, w, 0.05, 0.012, "#cfcabd"), undefined, 0, -0.06);
  k.box(0, G + 0.85, -0.06, 0.92, 0.018, 0.78, "#8f8d86");
  k.box(-0.41, G + 0.3, 0.355, 0.13, 0.13, 0.03, "#1c5fae");
  k.picture(-0.41, G + 0.305, 0.3712, 0.12, 0.12, tex("P"), 2);
  sign(k, "parking", 0.12, G + 0.175, 0.345, 0.34);
};
export const market: Draw = (k) => {
  lot(k, paver("#96918a"));
  for (const x of [-0.45, -0.15, 0.15, 0.45]) for (const z of [-0.42, -0.02, 0.36]) k.cyl(x, G, z, 0.009, 0.28, "#5f6a6a", { n: 6 });
  k.gable(0, G + 0.27, -0.24, 0.94, 0.1, 0.42, sheet("#4f7a62"), "#6f8f7f", 0.02);
  k.gable(0, G + 0.27, 0.17, 0.94, 0.1, 0.4, sheet("#4f7a62"), "#6f8f7f", 0.02);
  const tones = ["#b5342a", "#7fa03a", "#d98a1f", "#e8dcb4", "#5a8a4a", "#8a3f5a"];
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 6; i++) {
      const x = -0.38 + i * 0.15, z = -0.3 + r * 0.28;
      k.tilt(x, G + 0.04, z, 0.25, 0, () => { k.box(0, 0, 0, 0.12, 0.02, 0.1, wood("#a37a4c")); k.fine(() => { for (let q = 0; q < 6; q++) k.ball(-0.04 + (q % 3) * 0.04, 0.026, -0.022 + Math.floor(q / 3) * 0.045, 0.019, tones[(i + r * 2 + (q % 2)) % 6], 0.7, 6); }); });
      k.box(x, G, z, 0.1, 0.035, 0.07, "#6f665a");
      if ((i + r) % 2) person(k, x + 0.03, z - 0.075);
      k.fine(() => k.ball(x, G + 0.2, z, 0.009, glow("#fff0c0", 6), 1, 6));
    }
  sign(k, "market", 0, G + 0.24, 0.39, 0.44, 0.1);
  umbrella2(k); crowd(k, 0, 0.12, 0.8, 0.5, 8);
};
function umbrella2(k: Kit) { cart(k, -0.36, 0.41, 0, "#b8332b", "#efe6cf"); moto(k, 0.4, 0.43, 0.3); }
// Shopping malls: rounded glass atrium, lattice screen, big LED wall, roof garden.
function mall(k: Kit, big: boolean) {
  lot(k, paver("#b7b2a7"));
  const floors = big ? 4 : 3, f = 0.19, H = floors * f, body = big ? "#8f979b" : ["#d4cec0", "#c2c8ca", "#cfc2ae"][k.v];
  k.box(0, G, -0.08, 0.94, H, 0.76, body, "#8d8c86");
  // Lattice screen along the front, glass drum on the corner.
  k.box(-0.14, G + 0.17, 0.302, 0.62, H - 0.2, 0.006, "#4c555b");
  k.fine(() => { for (let i = 0; i < 13; i++) for (const s of [-1, 1]) k.bar([-0.43 + i * 0.048, G + 0.17, 0.312], [-0.43 + i * 0.048 + s * 0.045, G + H - 0.03, 0.312], 0.0045, "#d5d9d8", 4); });
  k.box(-0.14, G + H - 0.035, 0.31, 0.64, 0.03, 0.03, "#e4e2da");
  front(k, "in-shelf", -0.3, G + 0.005, 0.304, 0.28, 0.14); front(k, "in-gold", 0.02, G + 0.005, 0.304, 0.28, 0.14);
  k.cyl(0.31, G, 0.18, 0.18, H + 0.09, facade(P.curtain, "#d9dcd9", "#5b9cc4", 0.07, 0.095), { n: 24, top: "#9a9a94" });
  k.cyl(0.31, G + H + 0.09, 0.18, 0.185, 0.016, "#e9e7df", { n: 24 });
  k.box(0.31, G, 0.35, 0.16, 0.12, 0.03, glass("#8fb9cc", 1.6));
  k.box(0.31, G + 0.125, 0.385, 0.24, 0.014, 0.1, "#30363a");
  // Side LED wall and lit names.
  k.box(0.473, G + 0.2, -0.2, 0.012, H - 0.26, 0.42, "#15181b");
  k.at(0.4795, G + 0.215, -0.2, Math.PI / 2, () => k.picture(0, 0, 0, 0.4, H - 0.29, tex("screen" + k.v), 1.6));
  k.at(-0.4735, 0, -0.1, -Math.PI / 2, () => { k.box(0, G + 0.2, 0, 0.5, H - 0.27, 0.01, "#15181b"); k.picture(0, G + 0.215, 0.0056, 0.46, H - 0.3, tex("screen" + ((k.v + 1) % 4)), 1.6); });
  sign(k, big ? "mallB" : "mallA", -0.14, G + H + 0.01, 0.3, 0.5, 0.1, 2);
  k.fine(() => { for (let i = 0; i < 7; i++) bush(k, -0.4 + i * 0.06, 0.24, 0.035, G + H); for (let i = 0; i < 4; i++) k.box(-0.3 + i * 0.13, G + H, -0.3, 0.1, 0.05, 0.12, "#a7abab"); });
  if (big) {
    // Hotel and office tower above, blue glass with a bronze fin.
    k.prism(rounded(0.1, -0.2, 0.5, 0.4, 0.17, 5), G + H, 1.05, facade(P.curtain, "#c9d3d8", "#3f7fb5", 0.07, 0.11), { smooth: true });
    k.box(0.16, G + H, 0.002, 0.13, 1.12, 0.03, metal("#9a7a3c"));
    k.prism(rounded(0.1, -0.2, 0.42, 0.32, 0.13, 5), G + H + 1.05, 0.07, "#b9c2c6", { smooth: true });
  }
  for (const x of [-0.42, -0.24, -0.06]) palm(k, x, 0.42, 0.85);
  crowd(k, 0.15, 0.42, 0.5, 0.08, 8); car(k, 0.12, 0.43, Math.PI / 2, "#d6c22a", "taxi");
}
export const mallsmall: Draw = (k) => mall(k, false);
export const mallmid: Draw = (k) => mall(k, true);
export const homeEmpty: Draw = (k) => {
  lot(k, lawn("#8a9a58"), "#8b7a5c");
  for (const [x, z] of [[-0.44, 0.44], [0.44, 0.44], [-0.44, -0.44], [0.44, -0.44]]) k.box(x, G, z, 0.018, 0.09, 0.018, "#c98a2b");
  void thatch; void flag; void lamp;
};
