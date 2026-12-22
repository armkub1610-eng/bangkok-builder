import * as T from "three";
import { signWords as w } from "../../i18n/th";
import type { Rect } from "./builder";
// Every picture used on the models, painted once into one texture: shop interiors, signs, posters
// and screens. All names are fictional.
const S = 2048;
type G = CanvasRenderingContext2D;
type Slot = { x: number; y: number; w: number; h: number; draw: (g: G, w: number, h: number) => void };
const slots = new Map<string, Slot>();
let cx = 4, cy = 4, row = 0;
function add(name: string, wide: number, high: number, draw: Slot["draw"]) {
  if (cx + wide + 6 > S) {
    cx = 4;
    cy += row + 6;
    row = 0;
  }
  slots.set(name, { x: cx, y: cy, w: wide, h: high, draw });
  cx += wide + 6;
  row = Math.max(row, high);
}
export function tex(name: string): Rect {
  const s = slots.get(name) ?? slots.get("blank")!;
  return [(s.x + 1) / S, 1 - (s.y + s.h - 1) / S, (s.x + s.w - 1) / S, 1 - (s.y + 1) / S];
}
const font = (px: number) => `bold ${px}px "Noto Sans Thai"`;
function text(g: G, s: string, x: number, y: number, px: number, colour: string, max?: number, align: CanvasTextAlign = "center") {
  g.font = font(px);
  g.textAlign = align;
  g.textBaseline = "middle";
  g.fillStyle = colour;
  g.fillText(s, x, y, max);
}
const products = ["#c9402c", "#e7b548", "#5a8a5e", "#ecdfb4", "#4a8fa8", "#d9803c", "#8a4a78", "#f3efe2"];
function shelves(g: G, x: number, y: number, W: number, H: number, rows: number, k: number) {
  g.fillStyle = "#8c8f88";
  g.fillRect(x, y, W, H);
  const rh = H / rows;
  for (let r = 0; r < rows; r++) {
    let px = x + 2, i = 0;
    const tone = products[(r * 3 + k) % 8];
    while (px < x + W - 6) {
      const pw = 6 + ((i * 7 + r * 5 + k) % 5), ph = rh * (0.52 + ((i * 13 + r * 7) % 5) * 0.06);
      g.fillStyle = i % 5 < 3 ? tone : products[(i * 5 + r + k) % 8];
      g.fillRect(px, y + (r + 1) * rh - ph - 4, pw, ph);
      g.fillStyle = "#ffffff99";
      g.fillRect(px + 1, y + (r + 1) * rh - ph * 0.6 - 4, pw - 2, ph * 0.18);
      px += pw + 1.2;
      i++;
    }
    g.fillStyle = "#f7f3e4";
    g.fillRect(x, y + (r + 1) * rh - 4, W, 4);
    g.fillStyle = "#e08a2c";
    for (let q = x + 5; q < x + W - 10; q += 24) g.fillRect(q, y + (r + 1) * rh - 4, 11, 4);
  }
}
add("store", 1100, 380, (g, W, H) => {
  const wall = g.createLinearGradient(0, 0, 0, H);
  wall.addColorStop(0, "#fbfaf2");
  wall.addColorStop(0.45, "#eef0e6");
  wall.addColorStop(1, "#b9bdb4");
  g.fillStyle = wall;
  g.fillRect(0, 0, W, H);
  // Ceiling lights, category banner, back shelves, chillers and front gondolas.
  g.fillStyle = "#ffffff";
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) g.fillRect(20 + i * 124 - j * 6, 12 + j * 17, 84 - j * 14, 6 - j);
  g.fillStyle = "#1c7f79";
  g.fillRect(0, 66, W, 30);
  g.fillStyle = "#f0a531";
  g.fillRect(0, 96, W, 5);
  for (let i = 0; i < 4; i++) text(g, i % 2 ? w.promo : w.everyday, 140 + i * 275, 82, 20, "#fff");
  for (let i = 0; i < 7; i++) shelves(g, 8 + i * 157, 108, 148, 150, 4, i * 3);
  for (const x of [165, 636]) {
    g.fillStyle = "#26333b";
    g.fillRect(x, 104, 152, 160);
    for (let d = 0; d < 2; d++) {
      shelves(g, x + 6 + d * 74, 111, 66, 146, 5, d + 4);
      g.fillStyle = "#cfe9f540";
      g.fillRect(x + 6 + d * 74, 111, 66, 146);
    }
  }
  for (let i = 0; i < 5; i++) shelves(g, 30 + i * 226, 226, 150, 128, 3, i * 5 + 1);
  g.fillStyle = "#c8cbc3";
  g.fillRect(0, 354, W, 26);
  // Mullions and the frosted stripe on the glass.
  g.fillStyle = "#f7f6ee9a";
  g.fillRect(0, 232, W, 13);
  for (let q = 6; q < W; q += 46) {
    g.fillStyle = ["#1c7f79", "#f0a531", "#d9512c"][Math.floor(q / 46) % 3];
    g.fillRect(q, 235, 12, 7);
  }
  g.fillStyle = "#22292e";
  for (let i = 0; i <= 8; i++) g.fillRect(Math.min(W - 7, i * 137), 0, 7, H);
  g.fillRect(0, 0, W, 8);
  g.fillRect(0, 54, W, 6);
  g.fillRect(0, H - 9, W, 9);
});
add("stripes", 260, 110, (g, W, H) => {
  g.fillStyle = "#fbfaf4";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#f0a531";
  g.fillRect(0, 14, W, 22);
  g.fillStyle = "#1c7f79";
  g.fillRect(0, 46, W, 30);
  g.fillStyle = "#17464c";
  g.fillRect(0, 86, W, 12);
});
add("martlogo", 330, 110, (g, W, H) => {
  g.fillStyle = "#fbfaf4";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#f0a531";
  g.beginPath();
  g.arc(62, 55, 40, 0, 7);
  g.fill();
  g.fillStyle = "#1c7f79";
  g.beginPath();
  g.arc(76, 45, 31, 0, 7);
  g.fill();
  text(g, "24", 76, 47, 32, "#fff");
  text(g, w.mart, 214, 54, 62, "#17464c", 190);
});
add("poster", 130, 300, (g, W, H) => {
  g.fillStyle = "#33241d";
  g.fillRect(0, 0, W, H);
  text(g, w.coffee, W / 2, 26, 21, "#f3e6cf", 118);
  g.fillStyle = "#f5efe3";
  g.fillRect(26, 56, 42, 34);
  g.beginPath();
  g.arc(70, 72, 11, 0, 7);
  g.lineWidth = 5;
  g.strokeStyle = "#f5efe3";
  g.stroke();
  g.fillStyle = "#c98f55";
  g.fillRect(86, 46, 24, 46);
  w.coffeeMenu.forEach((t, i) => text(g, t, 12, 122 + i * 21, 14, "#f3e6cf", 108, "left"));
  for (let i = 0; i < 4; i++) {
    g.fillStyle = ["#e0b23c", "#c9402c", "#6d9d3c", "#e8dcc4"][i];
    g.fillRect(8 + (i % 2) * 58, 228 + Math.floor(i / 2) * 34, 55, 31);
    g.fillStyle = "#fff8";
    g.fillRect(20 + (i % 2) * 58, 238 + Math.floor(i / 2) * 34, 30, 11);
  }
});
add("atm", 90, 200, (g, W, H) => {
  g.fillStyle = "#e07b1c";
  g.fillRect(0, 0, W, H);
  text(g, w.atm, W / 2, 22, 24, "#fff", 80);
  g.fillStyle = "#1c2c3a";
  g.fillRect(16, 46, 58, 42);
  g.fillStyle = "#6fc2e8";
  g.fillRect(20, 50, 50, 34);
  g.fillStyle = "#3c4145";
  g.fillRect(12, 98, 66, 24);
  g.fillStyle = "#b9651a";
  g.fillRect(0, 130, W, 70);
});
add("banner", 340, 100, (g, W, H) => {
  const b = g.createLinearGradient(0, 0, W, 0);
  b.addColorStop(0, "#2f8f3c");
  b.addColorStop(1, "#b9cf38");
  g.fillStyle = b;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(44, 52, 24, 0, 7);
  g.fill();
  g.fillStyle = "#22292e";
  for (let i = 0; i < 5; i++) g.fillRect(40 + Math.cos(i * 1.257) * 16, 48 + Math.sin(i * 1.257) * 16, 8, 8);
  text(g, w.promo, 190, 40, 40, "#fff", 220);
  g.fillStyle = "#c9302c";
  g.fillRect(100, 66, 190, 26);
  text(g, w.mart24, 195, 80, 20, "#fff", 180);
});
// Interiors for ordinary shops: food, gold, chemist, workshop.
const rooms: [string, string, string][] = [["food", "#5c4632", "#ffcf86"], ["gold", "#8c1f1c", "#ffdc7a"], ["shelf", "#dfe5df", "#ffffff"], ["dark", "#38352f", "#e8c48a"]];
for (const [name, dark, light] of rooms)
  add("in-" + name, 380, 190, (g, W, H) => {
    const b = g.createLinearGradient(0, 0, 0, H);
    b.addColorStop(0, light);
    b.addColorStop(0.35, dark);
    b.addColorStop(1, "#2b2825");
    g.fillStyle = b;
    g.fillRect(0, 0, W, H);
    if (name === "food") {
      for (let i = 0; i < 5; i++) {
        g.fillStyle = "#b9bfc0";
        g.fillRect(20 + i * 74, 122, 56, 5);
        g.fillRect(45 + i * 74, 127, 5, 42);
        g.fillStyle = ["#c9402c", "#3a6ea5"][i % 2];
        g.fillRect(12 + i * 74, 142, 15, 28);
        g.fillStyle = "#33251c";
        g.beginPath();
        g.arc(38 + i * 74, 88, 9, 0, 7);
        g.fill();
        g.fillStyle = products[(i * 3) % 8];
        g.fillRect(26 + i * 74, 97, 25, 30);
      }
      for (let i = 0; i < 6; i++) {
        g.fillStyle = i % 2 ? "#e9dcc0" : "#c9402c";
        g.fillRect(10 + i * 62, 24, 50, 26);
      }
    } else if (name === "gold")
      for (let r = 0; r < 4; r++)
        for (let i = 0; i < 24; i++) {
          g.fillStyle = i % 3 ? "#f2c14e" : "#ffe9a8";
          g.beginPath();
          g.arc(14 + i * 15.6, 42 + r * 30, 6, 0, 7);
          g.fill();
        }
    else if (name === "shelf") for (let i = 0; i < 4; i++) shelves(g, 6 + i * 94, 30, 86, 140, 4, i * 2);
    else
      for (let i = 0; i < 34; i++) {
        g.fillStyle = ["#7d6a55", "#9aa1a6", "#a4583f", "#4f5d66"][i % 4];
        g.fillRect(8 + ((i * 53) % 350), 60 + ((i * 29) % 90), 20 + (i % 3) * 9, 16 + (i % 4) * 7);
      }
    g.fillStyle = "#2a2e30";
    for (const q of [0, W / 3 - 3, (2 * W) / 3 - 3, W - 6]) g.fillRect(q, 0, 6, H);
  });
add("shutter", 200, 160, (g, W, H) => {
  for (let y = 0; y < H; y += 8) {
    g.fillStyle = "#8e979b";
    g.fillRect(0, y, W, 5);
    g.fillStyle = "#666f74";
    g.fillRect(0, y + 5, W, 3);
  }
});
const label = (name: string, s: string, bg: string, ink = "#fff", W = 380, H = 74, trim?: string) =>
  add(name, W, H, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    if (trim) {
      g.strokeStyle = trim;
      g.lineWidth = 5;
      g.strokeRect(5, 5, W - 10, H - 10);
    }
    text(g, s, W / 2, H / 2 + 2, H * 0.56, ink, W - 28);
  });
const shopBg = [["#8e1f22", "#ffe08a"], ["#a3171b", "#ffd84f"], ["#1f7a4d", "#ffffff"], ["#20508f", "#ffffff"], ["#e9e2cf", "#a3171b"], ["#a23c78", "#ffffff"], ["#2b7f96", "#ffffff"], ["#d98a1f", "#3a2412"]];
w.shops.forEach(([a, b], i) => {
  add("shop" + i, 380, 92, (g, W, H) => {
    g.fillStyle = shopBg[i][0];
    g.fillRect(0, 0, W, H);
    text(g, a, W / 2, 36, 46, shopBg[i][1], W - 20);
    text(g, b, W / 2, 76, 22, shopBg[i][1], W - 60);
  });
  add("hang" + i, 70, 230, (g, W, H) => {
    g.fillStyle = shopBg[(i + 3) % 8][0];
    g.fillRect(0, 0, W, H);
    g.save();
    g.translate(W / 2, H / 2);
    g.rotate(Math.PI / 2);
    text(g, a, 0, 2, 40, shopBg[(i + 3) % 8][1], H - 14);
    g.restore();
  });
});
const scr = [["#0d1016", "#e9d9a6"], ["#e8e1da", "#9a4a5c"], ["#c4581c", "#fff1d2"], ["#123f66", "#dff3ff"]];
w.screens.forEach(([a, b], i) =>
  add("screen" + i, 440, 250, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, scr[i][0]);
    bg.addColorStop(1, i === 1 ? "#f7efe8" : i === 2 ? "#eaa03c" : "#1d2a3c");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    g.strokeStyle = g.fillStyle = scr[i][1];
    g.lineWidth = 6;
    if (i === 0) {
      g.beginPath();
      g.arc(W / 2, 128, 56, 0, 7);
      g.stroke();
      g.fillRect(W / 2 - 2, 88, 5, 42);
      g.fillRect(W / 2, 126, 34, 5);
      for (let k = 0; k < 12; k++) g.fillRect(W / 2 + Math.cos(k * 0.5236) * 46 - 2, 128 + Math.sin(k * 0.5236) * 46 - 2, 4, 4);
      text(g, a, W / 2, 34, 42, scr[i][1]);
      text(g, b, W / 2, 218, 26, scr[i][1]);
    } else {
      g.beginPath();
      if (i === 3) {
        g.moveTo(40, 150);
        g.lineTo(180, 80);
        g.lineTo(128, 170);
        g.lineTo(104, 150);
      } else if (i === 2) g.rect(66, 66, 70, 130);
      else g.ellipse(104, 140, 46, 62, 0, 0, 7);
      g.fill();
      text(g, a, 305, 105, 64, scr[i][1], 240);
      text(g, b, 305, 170, 26, scr[i][1], 240);
    }
  }),
);
for (const [k, bg, ink] of [
  ["police", "#7a1f2b", "#f6e3a1"], ["booth", "#7a1f2b", "#f6e3a1"], ["fire", "#b3261e", "#fff"], ["clinic", "#1f8a5b", "#fff"], ["hospital", "#f7f7f2", "#1f7a4d"], ["emergency", "#c22a22", "#fff"],
  ["school", "#f0e2b4", "#6d2f1c"], ["secondary", "#24507f", "#fff"], ["university", "#6b2f3a", "#f2d79a"], ["court", "#4a3a2a", "#f0d48a"], ["crimecourt", "#33363a", "#f0d48a"], ["justicehub", "#24507f", "#fff"],
  ["probation", "#4a5a6b", "#fff"], ["prison", "#54575a", "#fff"], ["jobcenter", "#d9772b", "#fff"], ["youth", "#2f7f5f", "#fff"], ["market", "#1f7a4d", "#ffe08a"], ["floating", "#7a4a26", "#ffe6b0"], ["weekend", "#8a1f1a", "#ffd76a"],
  ["streetfood", "#d1481f", "#fff2c0"], ["boxing", "#b3201c", "#ffe08a"], ["themepark", "#7a3fae", "#ffe36e"], ["hostel", "#e0b02c", "#30363b"], ["hotel", "#2a2320", "#f0cf87"], ["luxury", "#1b2430", "#f0cf87"], ["resort", "#2f6f6a", "#fff"],
  ["bus", "#1f4f8f", "#fff"], ["coach", "#1f6fa5", "#fff"], ["win", "#e8761c", "#fff"], ["station", "#173f7a", "#fff"], ["subway", "#1d3f86", "#fff"], ["airport", "#1f3550", "#fff"], ["pier", "#1f6f8f", "#fff"], ["ferry", "#1f6f8f", "#fff"],
  ["water", "#1f6fa5", "#fff"], ["power", "#30506b", "#fff"], ["recycle", "#2f8a45", "#fff"], ["factory", "#2f4f73", "#fff"], ["textile", "#8a3a5c", "#fff"], ["carplant", "#1f3f66", "#fff"], ["warehouse", "#3a6a86", "#fff"], ["mill", "#a8641c", "#fff3cf"],
  ["cargo", "#c2551c", "#fff"], ["conference", "#22384a", "#fff"], ["parking", "#1c5fae", "#fff"], ["mallA", "#20262c", "#f3efe4"], ["mallB", "#1d2f4a", "#ffe6b0"], ["mart24", "#17464c", "#fff"],
] as const)
  label(k, w[k], bg, ink, 300, 62);
add("P", 90, 90, (g, W) => {
  g.fillStyle = "#1c5fae";
  g.fillRect(0, 0, W, W);
  text(g, "P", W / 2, W / 2 + 4, 70, "#fff");
});
add("H", 90, 90, (g, W) => {
  g.fillStyle = "#4f7f6b";
  g.fillRect(0, 0, W, W);
  text(g, "H", W / 2, W / 2 + 4, 66, "#fff");
});
add("clock", 90, 90, (g, W) => {
  g.fillStyle = "#6b2f3a";
  g.fillRect(0, 0, W, W);
  g.fillStyle = "#fbf8ec";
  g.beginPath();
  g.arc(45, 45, 38, 0, 7);
  g.fill();
  g.fillStyle = "#22292e";
  g.fillRect(42, 18, 6, 30);
  g.fillRect(43, 42, 22, 6);
});
add("flag", 120, 80, (g, W, H) => {
  for (const [c, y, h] of [["#a51931", 0, 1], ["#f4f5f8", 1, 1], ["#2d2a4a", 2, 2], ["#f4f5f8", 4, 1], ["#a51931", 5, 1]] as const) {
    g.fillStyle = c;
    g.fillRect(0, (y * H) / 6, W, (h * H) / 6 + 1);
  }
});
add("field", 240, 130, (g, W, H) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#5b8f42" : "#66994a";
    g.fillRect((i * W) / 8, 0, W / 8 + 1, H);
  }
  g.strokeStyle = "#f3f3ea";
  g.lineWidth = 3;
  g.strokeRect(6, 6, W - 12, H - 12);
  g.strokeRect(6, 36, 30, H - 72);
  g.strokeRect(W - 36, 36, 30, H - 72);
  g.beginPath();
  g.moveTo(W / 2, 6);
  g.lineTo(W / 2, H - 6);
  g.moveTo(W / 2 + 20, H / 2);
  g.arc(W / 2, H / 2, 20, 0, 7);
  g.stroke();
});
add("court-floor", 200, 120, (g, W, H) => {
  g.fillStyle = "#3f7f6a";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#b9603a";
  g.fillRect(12, 10, W - 24, H - 20);
  g.strokeStyle = "#f6f3ea";
  g.lineWidth = 3;
  g.strokeRect(12, 10, W - 24, H - 20);
  g.beginPath();
  g.moveTo(W / 2, 10);
  g.lineTo(W / 2, H - 10);
  g.moveTo(W / 2 + 16, H / 2);
  g.arc(W / 2, H / 2, 16, 0, 7);
  g.stroke();
  for (const [x, a] of [[12, -1.57], [W - 12, 1.57]] as const) {
    g.beginPath();
    g.arc(x, H / 2, 36, a, a + Math.PI);
    g.stroke();
  }
});
add("blank", 16, 16, (g) => {
  g.fillStyle = "#ddd";
  g.fillRect(0, 0, 16, 16);
});
let map: T.CanvasTexture | undefined;
export function atlasMap() {
  if (map) return map;
  if (cy + row > S) console.warn("model atlas is full", cy + row);
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const paint = () => {
    for (const s of slots.values()) {
      g.save();
      g.beginPath();
      g.rect(s.x, s.y, s.w, s.h);
      g.clip();
      g.translate(s.x, s.y);
      s.draw(g, s.w, s.h);
      g.restore();
    }
  };
  paint();
  map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  // Thai letters arrive with the web font, so paint again once it is loaded.
  void document.fonts.load(font(40), "ก").then(() => {
    paint();
    map!.needsUpdate = true;
  });
  return map;
}
