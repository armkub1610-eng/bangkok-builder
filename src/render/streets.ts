import { displayWindow } from "./store";
import { surfaces } from "./surfaces";
import { signatures, variant } from "./signatures";
import * as T from "three";
import { shopName } from "../sim/shopnames";
import { adWords } from "../i18n/th";
import { visual } from "../config/balance";
import type { Cell } from "../sim/city";
type Box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
) => void;
// Tower facades: wall behind the glass, glass tint, frame tint, band colours between storeys,
// glass height per storey (short = ribbon windows) and pier width on the front.
type Facade = {
  wall: string;
  glass: string;
  frame: string;
  band: string[];
  crown: string;
  podium: string;
  glassH: number;
  pier: number;
};
const facades: Facade[] = [
  // Blue curtain wall.
  { wall: "#386079", glass: "#668ca0", frame: "#c6bda8", band: ["#73909b", "#394b60"], crown: "#8fa6b3", podium: "#d2d3cb", glassH: 0.268, pier: 0.012 },
  // Green glass with concrete bands.
  { wall: "#b9b7ad", glass: "#4f9079", frame: "#cfccc0", band: ["#c9c6ba", "#a8a49d"], crown: "#9aa69c", podium: "#c8c6bb", glassH: 0.17, pier: 0 },
  // Dark bronze glass.
  { wall: "#3a3531", glass: "#8a6f52", frame: "#3b3d40", band: ["#4a4038", "#2a2d31"], crown: "#b08a4e", podium: "#bdb5a6", glassH: 0.268, pier: 0.012 },
  // Pale sky glass with a gold crown.
  { wall: "#5d8fb5", glass: "#8fbbd9", frame: "#dfe6ea", band: ["#d8b65a", "#c9d6de"], crown: "#d8b65a", podium: "#dcd9cf", glassH: 0.285, pier: 0.008 },
  // Beige concrete grid.
  { wall: "#b89a74", glass: "#3f4b55", frame: "#c9ad85", band: ["#a98c68", "#c4a880"], crown: "#8f775a", podium: "#cdbb9d", glassH: 0.16, pier: 0.035 },
  // White residential block.
  { wall: "#e6e2d8", glass: "#4f6875", frame: "#f1eee6", band: ["#d5d0c4", "#e1d2b9"], crown: "#b9b3a6", podium: "#d9d5ca", glassH: 0.15, pier: 0.03 },
  // Charcoal glass.
  { wall: "#27343d", glass: "#3c5563", frame: "#5a656d", band: ["#394b60", "#1f2a31"], crown: "#6f7d87", podium: "#c4c6c2", glassH: 0.268, pier: 0.012 },
];
export function streets(scene: T.Scene) {
  const skin = surfaces(scene),
    sig = signatures(scene);
  const windows = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true }),
    visual.windows,
  );
  // Lit rooms are mostly warm, with some cool white offices and a few blue TV glows.
  const roomTones = ["#ffd386", "#ffd386", "#ffd386", "#ffd386", "#ffc56e", "#fff1d0", "#fff1d0", "#e3efff", "#e3efff", "#9fc4ff", "#ffb45e"].map(
      (c) => new T.Color(c),
    ),
    neonTones = ["#ff3d7f", "#35e0ff", "#ffd23f", "#7dff6b", "#ff7a2f", "#b56bff", "#ff4d4d"];
  const lit = (mat: T.Matrix4) => {
    if (windows.count >= visual.windows) return;
    const i = windows.count++;
    windows.setColorAt(i, roomTones[(Math.imul(i, 2654435761) >>> 8) % roomTones.length]);
    windows.setMatrixAt(i, mat);
  };
  // Neon tubes and glowing sign edges: unlit, bright enough to bloom, shown only at night.
  const neon = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, toneMapped: false }),
    visual.neon,
  );
  const tube = new T.Color();
  function glow(x: number, y: number, z: number, w: number, h: number, d: number, colour: string) {
    if (neon.count >= visual.neon) return;
    neon.setColorAt(neon.count, tube.set(colour));
    neon.setMatrixAt(neon.count++, new T.Matrix4().makeScale(w, h, d).setPosition(x, y, z));
  }
  // Shop signs share one atlas texture. Each distinct shop name gets a slot that is painted on
  // first use, so a city can show hundreds of different names with a single draw call.
  const cols = 12,
    rows = 48,
    cw = 170,
    ch = 42,
    atlas = document.createElement("canvas");
  atlas.width = cols * cw;
  atlas.height = rows * ch;
  const ag = atlas.getContext("2d")!,
    atlasMap = new T.CanvasTexture(atlas),
    slots = new Map<string, number>(),
    painted: Array<[string, number, boolean]> = [],
    owner: string[] = [],
    slotAttr = new T.InstancedBufferAttribute(new Float32Array(visual.signs), 1),
    tones = ["#bd283c", "#027f74", "#772b84", "#c4651a", "#1c5fa8", "#6b7a1f", "#a1305e", "#2b6b52"];
  atlasMap.colorSpace = T.SRGBColorSpace;
  function paint(name: string, slot: number, chain: boolean) {
    const x = (slot % cols) * cw,
      y = Math.floor(slot / cols) * ch,
      hue = [...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    ag.fillStyle = chain ? (name.startsWith("ไนน์") ? "#e8590c" : "#1d4ed8") : tones[hue % tones.length];
    ag.fillRect(x, y, cw, ch);
    ag.strokeStyle = chain ? "#ffffff" : "#ffda80";
    ag.lineWidth = 3;
    ag.strokeRect(x + 2, y + 2, cw - 4, ch - 4);
    ag.fillStyle = "white";
    ag.font = 'bold 25px "Noto Sans Thai"';
    ag.textAlign = "center";
    ag.fillText(name, x + cw / 2, y + 30, cw - 14);
  }
  document.fonts.ready.then(() => {
    for (const [n, i, c] of painted) paint(n, i, c);
    atlasMap.needsUpdate = true;
  });
  const board = new T.InstancedMesh(
    new T.PlaneGeometry(0.8, 0.2),
    new T.MeshBasicMaterial({ map: atlasMap, side: T.DoubleSide }),
    visual.signs,
  );
  board.geometry.setAttribute("slot", slotAttr);
  board.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float slot;")
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
        vMapUv = vec2((mod(slot, ${cols}.) + uv.x) / ${cols}., 1. - (floor(slot / ${cols}.) + 1. - uv.y) / ${rows}.);`,
      );
  };
  let next = 0;
  const signs = [board];
  function put(x: number, z: number, matrix: T.Matrix4) {
    if (board.count >= visual.signs) return;
    const { name, chain } = shopName(x, z);
    let slot = slots.get(name);
    if (slot === undefined) {
      slot = next++ % (cols * rows);
      const old = owner[slot];
      if (old !== undefined) slots.delete(old);
      owner[slot] = name;
      slots.set(name, slot);
      painted[slot] = [name, slot, chain];
      paint(name, slot, chain);
      atlasMap.needsUpdate = true;
    }
    slotAttr.setX(board.count, slot);
    board.setMatrixAt(board.count++, matrix);
  }
  // Billboards and LED screens share one atlas, one advert per slot, painted once.
  const adCols = 4,
    adRows = Math.ceil(adWords.length / adCols),
    aw = 320,
    ah = 180,
    adCanvas = document.createElement("canvas");
  adCanvas.width = adCols * aw;
  adCanvas.height = adRows * ah;
  const adG = adCanvas.getContext("2d")!,
    adMap = new T.CanvasTexture(adCanvas),
    adTones: [string, string, string][] = [
      ["#0b1020", "#1b3a6b", "#ffd23f"],
      ["#7a1027", "#d9364b", "#fff3d6"],
      ["#06382f", "#10a37f", "#eafff6"],
      ["#2a0f4a", "#7d3fd1", "#ffe36e"],
      ["#04283f", "#1687c9", "#ffffff"],
      ["#3a1d05", "#e07a1f", "#fff6e0"],
    ];
  adMap.colorSpace = T.SRGBColorSpace;
  adMap.anisotropy = 4;
  function paintAds() {
    adWords.forEach(([brand, line], i) => {
      const x = (i % adCols) * aw,
        y = Math.floor(i / adCols) * ah,
        [dark, mid, ink] = adTones[i % adTones.length],
        bg = adG.createLinearGradient(x, y, x + aw, y + ah);
      bg.addColorStop(0, dark);
      bg.addColorStop(1, mid);
      adG.fillStyle = bg;
      adG.fillRect(x, y, aw, ah);
      // A simple graphic per advert: disc, rays, stripes or a rising bar chart.
      adG.fillStyle = ink;
      adG.globalAlpha = 0.9;
      if (i % 4 === 0) {
        adG.beginPath();
        adG.arc(x + 62, y + 70, 38, 0, Math.PI * 2);
        adG.fill();
        adG.fillStyle = dark;
        adG.beginPath();
        adG.arc(x + 62, y + 70, 28, 0, Math.PI * 2);
        adG.fill();
        adG.fillStyle = ink;
        adG.fillRect(x + 60, y + 48, 4, 24);
        adG.fillRect(x + 60, y + 68, 18, 4);
      } else if (i % 4 === 1)
        for (let k = 0; k < 5; k++) adG.fillRect(x + 22 + k * 17, y + 30 + k * 8, 10, 86 - k * 16);
      else if (i % 4 === 2) {
        adG.beginPath();
        adG.moveTo(x + 20, y + 112);
        adG.lineTo(x + 62, y + 28);
        adG.lineTo(x + 104, y + 112);
        adG.fill();
      } else for (let k = 0; k < 4; k++) adG.fillRect(x + 24 + k * 20, y + 108 - k * 22, 14, 10 + k * 22);
      adG.globalAlpha = 1;
      adG.fillStyle = "#ffffff";
      adG.textAlign = "left";
      adG.font = 'bold 34px "Noto Sans Thai"';
      adG.fillText(brand, x + 120, y + 78, aw - 132);
      adG.fillStyle = ink;
      adG.font = '22px "Noto Sans Thai"';
      adG.fillText(line, x + 120, y + 116, aw - 132);
      adG.fillRect(x + 120, y + 130, 60, 5);
    });
    adMap.needsUpdate = true;
  }
  paintAds();
  document.fonts.ready.then(paintAds);
  const adSlot = new T.InstancedBufferAttribute(new Float32Array(visual.ads), 1),
    screens = new T.InstancedMesh(
      new T.PlaneGeometry(1, ah / aw),
      new T.MeshBasicMaterial({ map: adMap, toneMapped: false }),
      visual.ads,
    );
  screens.geometry.setAttribute("slot", adSlot);
  screens.material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float slot;")
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>
        vMapUv = vec2((mod(slot, ${adCols}.) + uv.x) / ${adCols}., 1. - (floor(slot / ${adCols}.) + 1. - uv.y) / ${adRows}.);`,
      );
  };
  // `side` turns the screen to face +x instead of +z.
  const turn = new T.Matrix4().makeRotationY(Math.PI / 2),
    size = new T.Vector3();
  function advert(pick: number, x: number, y: number, z: number, width: number, side: boolean) {
    if (screens.count >= visual.ads) return;
    adSlot.setX(screens.count, pick % adWords.length);
    m.identity();
    if (side) m.copy(turn);
    screens.setMatrixAt(screens.count++, m.scale(size.set(width, width, 1)).setPosition(x, y, z));
  }
  const display = new T.InstancedMesh(
    new T.PlaneGeometry(0.81, 0.35),
    displayWindow(),
    visual.signs,
  );
  // Circular barrel vault running the full length of the elevated platform.
  const vault = new T.CylinderGeometry(0.74, 0.74, 1, 20, 1, true, -0.83, 1.66);
  vault.rotateZ(Math.PI / 2);
  vault.rotateX(-Math.PI / 2);
  const canopy = new T.InstancedMesh(
    vault,
    new T.MeshStandardMaterial({
      color: 0x8f999e,
      metalness: 0.54,
      roughness: 0.34,
      side: T.DoubleSide,
    }),
    visual.signs,
  );
  canopy.castShadow = canopy.receiveShadow = true;
  const all = [windows, display, canopy, neon, screens, ...signs];
  scene.add(...all);
  const m = new T.Matrix4();
  function clear() {
    skin.clear();
    sig.clear();
    for (const o of all) o.count = 0;
  }
  clear();
  function flush() {
    skin.flush();
    sig.flush();
    for (const o of all) {
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
      slotAttr.needsUpdate = true;
      adSlot.needsUpdate = true;
      o.computeBoundingSphere();
    }
  }
  function light(x: number, y: number, z: number, w: number, h: number) {
    lit(m.makeScale(w, h, 0.018).setPosition(x, y, z));
  }
  function draw(
    c: Cell,
    cube: Box,
    horizontal: boolean,
    across: (d: number) => boolean,
  ) {
    const x = c.x + 0.5,
      z = c.z + 0.5,
      k = c.kind,
      n = Math.abs(c.x * 17 + c.z * 13);
    if (k === "park" || k === "pond") skin.garden(x, z, k === "pond");
    if (["main", "avenue", "boulevard", "road", "soi", "expressway"].includes(k)) {
      if (k !== "expressway") skin.asphalt(x, z);
      sig.draw("street", x, z, n, cube, light, { kind: k, along: horizontal, across, mods: c.mods, signal: c.signal });
      return false;
    }
    const v = variant(c.x, c.z);
    if (k === "home" && c.tier === 1) return sig.draw("house", x, z, n, cube, light, { v });
    if (k === "home" && c.tier === 2) return sig.draw("townhouse", x, z, n, cube, light, { v });
    if ((k === "shop" && c.tier) || (k === "home" && c.tier === 3)) {
      skin.storefront(x, z);
      sig.draw("shoptop", x, z, n, cube, light, { v, kind: k });
      put(c.x, c.z, m.makeTranslation(x, k === "shop" ? 0.7 : 0.72, z + 0.51));
      // Neon tube under the sign and, on some shops, a vertical tube at the corner.
      const tone = neonTones[n % neonTones.length],
        signY = k === "shop" ? 0.7 : 0.72;
      glow(x, signY - 0.115, z + 0.515, 0.8, 0.014, 0.014, tone);
      if (n % 3 === 0) glow(x - 0.43, 0.42, z + 0.5, 0.016, 0.5, 0.016, neonTones[(n + 3) % neonTones.length]);
      if (k === "shop" && display.count < visual.signs) {
        display.setMatrixAt(
          display.count++,
          m.makeTranslation(x, 0.322, z + 0.434),
        );
        cube(x, 0.535, z + 0.446, 0.92, 0.032, 0.11, "#e1f2de");
        light(x, 0.524, z + 0.504, 0.88, 0.023);
      } else
        for (const q of [-0.3, -0.1, 0.1, 0.3])
          light(x + q, 0.32, z + 0.431, 0.177, 0.312);
      if (k === "home") {
        for (const level of [0.98, 1.42])
          for (const j of [-1, 0, 1])
            if ((n + j) % 3) light(x + j * 0.25, level, z + 0.432, 0.135, 0.17);
      }
      if (n % 2 === 1) {
        // Parked scooter with twin tyres, saddle, headstock and lamp.
        for (const dx of [-0.115, 0.115])
          cube(x + dx, 0.17, z + 0.65, 0.083, 0.12, 0.07, "#1c2431");
        cube(x, 0.225, z + 0.65, 0.26, 0.092, 0.085, "#d44836");
        cube(x - 0.055, 0.29, z + 0.65, 0.16, 0.044, 0.09, "#202935");
        cube(x + 0.1, 0.32, z + 0.65, 0.035, 0.18, 0.035, "#313945");
        cube(x + 0.11, 0.41, z + 0.65, 0.075, 0.055, 0.11, "#ffe097");
      }
      if (n % 2 === 0) {
        cube(x + 0.26, 0.23, z + 0.7, 0.35, 0.21, 0.18, "#b7d3cc");
        cube(x + 0.26, 0.48, z + 0.7, 0.02, 0.48, 0.02, "#323539");
        for (let j = 0; j < 4; j++)
          cube(
            x + 0.08 + j * 0.12,
            0.67,
            z + 0.7,
            0.12,
            0.045,
            0.42,
            j % 2 ? "#fcc941" : "#15915e",
          );
      }
    }
    if (k === "flat" && c.tier)
      for (let i = 0; i < 5; i++)
        light(x + 0.5, 0.4 + i * 0.6, z + 1.37, 1.3, 0.17);
    if (
      k === "temple" ||
      k === "justicehub" ||
      k === "school" ||
      k === "clinic"
    ) {
      cube(x - 0.45, 0.35, z + 0.45, 0.055, 0.67, 0.055, "#dfbb5d");
      cube(x - 0.45, 0.7, z + 0.45, 0.18, 0.15, 0.18, "#ffe5a5");
      cube(x - 0.45, 0.8, z + 0.45, 0.25, 0.06, 0.25, "#dc4529");
    }
    if (sig.draw(k, x, z, n, cube, light)) return true;
    if (k === "minimart") {
      // Convenience store: white box, striped fascia, bright glass front, sign and parked bikes.
      cube(x, 0.36, z, 0.92, 0.5, 0.8, "#f4f3ee");
      cube(x, 0.66, z, 0.98, 0.07, 0.86, "#dfe3e4");
      cube(x - 0.25, 0.77, z - 0.2, 0.22, 0.14, 0.2, "#c8ccd0");
      for (const [i, col] of ["#0f8f8a", "#ffd23f", "#ffffff"].entries())
        cube(x, 0.555 + i * 0.03, z + 0.41, 0.94, 0.03, 0.04, col);
      skin.storefront(x, z);
      put(c.x, c.z, m.makeTranslation(x, 0.78, z + 0.44));
      if (display.count < visual.signs) display.setMatrixAt(display.count++, m.makeTranslation(x, 0.322, z + 0.434));
      light(x, 0.524, z + 0.504, 0.88, 0.023);
      glow(x, 0.645, z + 0.445, 0.92, 0.014, 0.014, "#35e0ff");
      for (const dx of [-0.3, -0.12, 0.2]) {
        cube(x + dx, 0.2, z + 0.66, 0.07, 0.14, 0.24, ["#d44836", "#2f6fb5", "#1c2431"][Math.round((dx + 0.3) * 4) % 3]);
        cube(x + dx, 0.3, z + 0.6, 0.09, 0.05, 0.06, "#202935");
      }
      return true;
    }
    if (k === "mallsmall" || k === "mallmid") {
      // Shopping mall: a wide block with a glass atrium, entrance canopy, advert screens, a lit
      // rooftop sign and, on the larger one, a glass corner tower.
      const mid = k === "mallmid",
        floors = mid ? 5 : 3,
        hgt = floors * 0.34,
        roofY = 0.11 + hgt,
        accent = neonTones[n % neonTones.length];
      cube(x, 0.11 + hgt / 2, z, 0.96, hgt, 0.92, mid ? "#e6e0d2" : "#efe9dc");
      cube(x, roofY + 0.03, z, 1, 0.06, 0.96, mid ? "#b8442f" : "#2f7f9c");
      for (let i = 0; i < floors; i++) {
        const y = 0.28 + i * 0.34;
        skin.floor(x, y, z + 0.37, 0.42, 0.2, "#7fb6d6", "#ffffff", 0.3, 0.012);
        for (const sx of [-0.36, 0.36]) {
          cube(x + sx, y, z + 0.462, 0.2, 0.16, 0.012, "#3b5563");
          if ((n + i) % 3) light(x + sx, y, z + 0.47, 0.18, 0.13);
        }
        cube(x, y + 0.165, z + 0.465, 0.97, 0.025, 0.02, "#c9c2b2");
      }
      cube(x, 0.36, z + 0.56, 0.5, 0.03, 0.16, "#3a4650");
      for (const sx of [-0.22, 0.22]) cube(x + sx, 0.19, z + 0.62, 0.03, 0.34, 0.03, "#8f999d");
      // Rooftop: plant, and parking bays on the small mall.
      cube(x - 0.28, roofY + 0.13, z - 0.26, 0.26, 0.14, 0.28, "#aeb4b8");
      if (!mid) for (let j = -1; j <= 2; j++) cube(x + j * 0.14, roofY + 0.065, z + 0.05, 0.012, 0.01, 0.3, "#f3f3ee");
      else {
        for (let i = 0; i < 4; i++) {
          skin.floor(x + 0.28, roofY + 0.2 + i * 0.3, z - 0.24, 0.34, 0.34, "#5fa3c9", "#e6ecef", 0.27, 0.012);
          cube(x + 0.28, roofY + 0.2 + i * 0.3, z - 0.24, 0.33, 0.3, 0.33, "#3d6f96");
        }
        cube(x + 0.28, roofY + 1.28, z - 0.24, 0.38, 0.05, 0.38, "#d8b65a");
      }
      cube(x + 0.487, 0.11 + hgt * 0.58, z, 0.02, 0.44, 0.72, "#15191d");
      advert(n, x + 0.5, 0.11 + hgt * 0.58, z, 0.68, true);
      if (mid) {
        cube(x - 0.3, roofY - 0.25, z + 0.47, 0.34, 0.22, 0.02, "#15191d");
        advert(n + 5, x - 0.3, roofY - 0.25, z + 0.485, 0.31, false);
      }
      put(c.x + 8192, c.z, m.makeScale(1.05, 1.5, 1).setPosition(x, roofY + 0.24, z + 0.42));
      glow(x, roofY + 0.07, z + 0.49, 0.98, 0.02, 0.02, accent);
      glow(x, 0.385, z + 0.645, 0.5, 0.014, 0.014, accent);
      return true;
    }
    if (
      [
        "tower",
        "luxury",
        "hotel",
        "techoffice",
        "socialflat",
        "hostel",
        "conference",
      ].includes(k)
    ) {
      // Each tower picks a facade, footprint, setback and crown from its position, so a
      // skyline mixes blue, green and bronze glass with concrete and white residential blocks.
      const h = (Math.imul(c.x, 73856093) ^ Math.imul(c.z, 19349663)) >>> 0,
        modest = k === "socialflat" || k === "hostel",
        // Each kind keeps to its own look: white balcony condos, warm hotels with a lit crown,
        // low green-glass tech offices, and office towers in any glass.
        lux = k === "luxury",
        hot = k === "hotel",
        tech = k === "techoffice",
        f = modest
          ? facades[4 + (h % 2)]
          : lux
            ? facades[[5, 3][h % 2]]
            : hot
              ? facades[[4, 2][h % 2]]
              : tech
                ? facades[[1, 0][h % 2]]
                : facades[h % facades.length],
        floors = k === "tower" ? 12 + (h % 16) : lux ? 14 + (h % 8) : hot ? 9 + (h % 6) : tech ? 5 + (h % 3) : k === "hostel" ? 3 : 6 + (n % 6),
        w0 = tech ? 0.9 : lux ? 0.8 : [0.8, 0.7, 0.86][(h >>> 3) % 3],
        d0 = tech ? 0.8 : lux ? 0.58 : [0.72, 0.64, 0.76][(h >>> 5) % 3],
        steps = modest || lux || tech ? 0 : hot ? 1 : (h >>> 7) % 3,
        crown = modest ? 0 : lux || tech ? 4 : hot ? 2 : (h >>> 9) % 4,
        garden = lux ? floors >> 1 : -1;
      cube(x, 0.36, z, 0.97, 0.7, 0.92, f.podium);
      for (const j of [-1, 0, 1]) {
        cube(x + j * 0.294, 0.355, z + 0.465, 0.256, 0.48, 0.02, "#3b555c");
        cube(x + 0.485, 0.355, z + j * 0.29, 0.02, 0.48, 0.25, "#415b64");
      }
      cube(x, 0.61, z + 0.45, 0.98, 0.044, 0.22, "#948878");
      cube(x, 0.13, z + 0.471, 0.91, 0.055, 0.12, "#b7b4ac");
      let w = w0,
        d = d0;
      for (let i = 0; i < floors; i++) {
        const y = 0.83 + i * 0.32,
          part = i / floors,
          shrink =
            steps === 0
              ? 1
              : steps === 1
                ? part > 0.75
                  ? 0.78
                  : 1
                : part > 0.82
                  ? 0.62
                  : part > 0.55
                    ? 0.82
                    : 1;
        w = w0 * shrink;
        d = d0 * (steps === 2 ? shrink : 1);
        if (i === garden) {
          // Sky garden: an open floor on columns with planting.
          cube(x, y, z, w * 0.5, 0.31, d * 0.6, f.wall);
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
            cube(x + sx * (w / 2 - 0.03), y, z + sz * (d / 2 - 0.03), 0.05, 0.31, 0.05, f.frame);
            cube(x + sx * w * 0.36, y - 0.08, z + sz * d * 0.2, 0.12, 0.12, 0.14, "#4f9a45");
          }
          cube(x, y + 0.14, z, w + 0.035, 0.033, d + 0.045, f.frame);
          continue;
        }
        if (lux)
          // A balcony with a glass rail on every floor, front and back.
          for (const side of [-1, 1]) {
            cube(x, y - 0.145, z + side * (d / 2 + 0.05), w, 0.02, 0.1, "#f1eee6");
            cube(x, y - 0.09, z + side * (d / 2 + 0.098), w, 0.09, 0.008, "#9fc3d9");
          }
        skin.floor(x, y, z, w, d, f.glass, f.frame, f.glassH, f.pier);
        cube(x, y, z, w, 0.31, d, f.wall);
        cube(x, y + 0.14, z, w + 0.035, 0.033, d + 0.045, f.band[h % f.band.length]);
        for (let j = 0; j < 3; j++)
          if ((n * 3 + j * 13 + i * 7 + i * j) % 5 > 1) {
            light(x + (j - 1) * w * 0.25, y, z + d / 2 + 0.021, 0.15, f.glassH * 0.63);
            light(x + (j - 1) * w * 0.25, y, z - d / 2 - 0.012, 0.15, f.glassH * 0.63);
            lit(
              m
                .makeScale(0.015, f.glassH * 0.63, 0.14)
                .setPosition(x + w / 2 + 0.01, y, z + (j - 1) * d * 0.27),
            );
          }
      }
      const top = 0.83 + floors * 0.32 - 0.16;
      if (crown === 0) cube(x, top + 0.19, z, 0.4, 0.38, 0.42, "#8b9aa5");
      else if (crown === 1) {
        // Slender spire.
        cube(x, top + 0.12, z, w * 0.6, 0.24, d * 0.6, f.wall);
        cube(x, top + 0.42, z, w * 0.3, 0.36, d * 0.3, f.frame);
        cube(x, top + 1, z, 0.035, 0.8, 0.035, "#d9dde0");
      } else if (crown === 2)
        // Stepped pyramid crown.
        for (let j = 0; j < 4; j++)
          cube(x, top + 0.07 + j * 0.14, z, w * (0.9 - j * 0.22), 0.14, d * (0.9 - j * 0.22), f.crown);
      else if (crown === 4) cube(x, top + 0.04, z, w + 0.04, 0.08, d + 0.05, f.frame);
      else {
        // Flat roof with a parapet, plant room and helipad.
        cube(x, top + 0.04, z, w + 0.04, 0.08, d + 0.05, f.frame);
        cube(x - w * 0.22, top + 0.16, z - d * 0.2, w * 0.3, 0.16, d * 0.3, "#8b9aa5");
        cube(x + w * 0.16, top + 0.095, z + d * 0.12, w * 0.4, 0.03, w * 0.4, "#e9ecee");
      }
      sig.draw("towertop", x, z, n, cube, light, { kind: k, top, w, d, v: crown });
      if (tech) {
        // Glass atrium rising through the lower floors.
        cube(x, 0.83 + 0.32, z + d0 / 2 + 0.035, w0 * 0.36, 0.95, 0.07, "#bfe3f0");
        light(x, 0.83 + 0.32, z + d0 / 2 + 0.075, w0 * 0.3, 0.85);
      }
      if (hot) {
        // Entrance canopy on columns and a tall lit blade sign on the corner.
        cube(x, 0.5, z + 0.6, 0.52, 0.03, 0.22, "#8a251b");
        for (const sx of [-0.23, 0.23]) cube(x + sx, 0.3, z + 0.69, 0.025, 0.38, 0.025, "#d8b65a");
        const mid = 0.83 + (top - 0.83) * 0.55,
          tall = (top - 0.83) * 0.5;
        cube(x + w0 / 2 + 0.035, mid, z + d0 / 2 - 0.06, 0.05, tall, 0.1, "#15191d");
        glow(x + w0 / 2 + 0.035, mid, z + d0 / 2 - 0.005, 0.03, tall * 0.92, 0.016, "#ffd98a");
        for (const side of [-1, 1]) glow(x, top + 0.57, z + side * (d * 0.12 + 0.02), w * 0.24, 0.02, 0.02, "#ffd98a");
      }
      if (!modest) {
        const tone = neonTones[(h >>> 11) % neonTones.length];
        // Glowing band along the podium edge.
        glow(x, 0.645, z + 0.565, 0.98, 0.016, 0.016, tone);
        // Half of the towers outline their roof line, a quarter run a tube up one corner.
        if ((h >>> 14) % 2 === 0)
          for (const side of [-1, 1]) glow(x, top + 0.015, z + side * (d / 2 + 0.03), w + 0.04, 0.02, 0.02, tone);
        if ((h >>> 15) % 4 === 0) glow(x - w0 / 2 - 0.02, 0.83 + (top - 0.83) * 0.35, z + d0 / 2 + 0.02, 0.02, (top - 0.83) * 0.7, 0.02, tone);
        // LED screen on one podium in three; a large billboard on one tower wall in four.
        if ((h >>> 19) % 3 === 0) {
          cube(x, 0.37, z + 0.482, 0.68, 0.4, 0.02, "#15191d");
          advert(h >>> 4, x, 0.37, z + 0.497, 0.64, false);
        }
        if ((h >>> 21) % 4 === 0 && floors >= 10) {
          const by = 0.83 + floors * 0.32 * 0.4,
            side = (h >>> 23) % 2 === 1,
            bw = (side ? d0 : w0) * 0.95,
            bh = (bw * ah) / aw;
          if (side) {
            cube(x + w0 / 2 + 0.025, by, z, 0.03, bh + 0.05, bw + 0.05, "#15191d");
            advert(h >>> 6, x + w0 / 2 + 0.045, by, z, bw, true);
          } else {
            cube(x, by, z + d0 / 2 + 0.03, bw + 0.05, bh + 0.05, 0.03, "#15191d");
            advert(h >>> 6, x, by, z + d0 / 2 + 0.05, bw, false);
          }
        }
        // One tower in three carries a lit rooftop sign with a fictional name.
        if (hot || (h >>> 17) % 3 === 0)
          put(c.x + 4096, c.z, m.makeScale(0.95, 1.5, 1).setPosition(x, top + (crown === 3 ? 0.3 : 0.62), z + d / 2 + 0.035));
      }
      return true;
    }
    if (
      [
        "court",
        "crimecourt",
        "prison",
        "probation",
        "youth",
        "jobcenter",
        "justicehub",
      ].includes(k)
    ) {
      cube(x, 0.6, z, 0.86, 1, 0.68, "#8694a7");
      for (let j = -2; j <= 2; j++)
        cube(x + j * 0.18, 0.62, z + 0.38, 0.08, 1, 0.1, "#ffebcc");
      for (let j = 0; j < 3; j++)
        cube(
          x,
          1.13 + j * 0.09,
          z,
          0.99 - j * 0.21,
          0.1,
          0.88 - j * 0.1,
          "#435971",
        );
      return true;
    }
    if (
      [
        "factory",
        "mill",
        "carplant",
        "textile",
        "warehouse",
        "gas",
        "burn",
        "cargo",
        "railyard",
        "deepport",
        "riverport",
      ].includes(k)
    ) {
      cube(x, 0.4, z, 0.9, 0.74, 0.85, "#ad9e87");
      for (let j = -1; j <= 1; j++)
        cube(x + j * 0.29, 0.82, z, 0.25, 0.15, 0.88, "#5f7987");
      for (const i of [0, 1, 2, 3])
        cube(
          x + 0.3,
          1 + i * 0.22,
          z - 0.28,
          0.15,
          0.22,
          0.15,
          i % 2 ? "#e4714a" : "#eee4cf",
        );
      return true;
    }
    if (
      ["farm", "orchid", "shrimp", "beach", "seawall", "mangrove"].includes(k)
    ) {
      cube(
        x,
        0.14,
        z,
        1,
        0.18,
        1,
        k === "beach" ? "#ebd598" : k === "seawall" ? "#899399" : "#699347",
      );
      for (let j = -2; j <= 2; j++)
        cube(
          x + j * 0.185,
          0.24,
          z,
          0.13,
          0.05,
          0.86,
          k === "shrimp" ? "#59b4bc" : k === "beach" ? "#ffdf97" : "#bad477",
        );
      return true;
    }
    if (
      [
        "skystation",
        "monorail",
        "subway",
        "track",
        "busstation",
        "airport",
        "bridge",
        "ferry",
        "marina",
      ].includes(k)
    ) {
      const vertical = !horizontal;
      const base = cube;
      if ((k === "track" || k === "skystation") && !horizontal) {
        cube = (a, b, d, w, h, l, t) =>
          base(x + d - z, b, z + a - x, l, h, w, t);
        horizontal = true;
      }
      const y = k === "subway" ? 0.25 : 1.4;
      cube(x, y / 2, z, 0.22, y, 0.24, "#c2bfad");
      cube(
        x,
        y,
        z,
        horizontal ? 1 : 0.58,
        0.15,
        horizontal ? 0.58 : 1,
        "#8f999d",
      );
      for (const j of [-0.16, 0.16])
        cube(
          x + (horizontal ? 0 : j),
          y + 0.1,
          z + (horizontal ? j : 0),
          horizontal ? 1 : 0.045,
          0.05,
          horizontal ? 0.045 : 1,
          "#344053",
        );
      if (k === "skystation") {
        if (canopy.count < visual.signs)
          canopy.setMatrixAt(
            canopy.count++,
            m
              .makeRotationY(vertical ? Math.PI / 2 : 0)
              .setPosition(x, y + 0.1, z),
          );
        for (const d of [-1, 1]) {
          cube(x, y + 0.61, z + d * 0.54, 1, 0.045, 0.045, "#e5ded0");
          light(x, y + 0.56, z + d * 0.49, 0.94, 0.022);
        }
        for (const d of [-1, 1]) {
          cube(x, y + 0.14, z + d * 0.367, 1, 0.12, 0.235, "#e6ddc9");
          cube(x, y + 0.32, z + d * 0.462, 1, 0.24, 0.027, "#335569");
          cube(x, y + 0.47, z + d * 0.462, 1, 0.045, 0.042, "#d2e2ed");
          for (let i = -3; i <= 3; i++)
            cube(
              x + i * 0.15,
              y + 0.34,
              z + d * 0.48,
              0.018,
              0.32,
              0.018,
              "#c6bdad",
            );
        }
        for (const j of [-0.17, 0.17]) {
          cube(x, y + 0.334, z + j, 0.985, 0.33, 0.27, "#edede8");
          cube(x, y + 0.365, z + j, 0.99, 0.155, 0.28, "#153b50");
          cube(x, y + 0.255, z + j, 0.99, 0.035, 0.28, "#d34b46");
          for (const dx of [-0.4, -0.2, 0, 0.2, 0.4])
            cube(x + dx, y + 0.35, z + j, 0.022, 0.25, 0.29, "#e4e8dc");
        }
      }
      if (!["track", "bridge"].includes(k)) {
        for (const d of [-0.4, 0.4])
          cube(x + d, y + 0.34, z, 0.06, 0.69, 0.07, "#cfdfdf");
        if (k !== "skystation")
          for (let i = -4; i <= 4; i++)
            cube(
              x,
              y + 0.81 - i * i * 0.013,
              z + i * 0.115,
              1,
              0.055,
              0.122,
              i % 2 ? "#69848f" : "#8ca3a9",
            );
      }
      return true;
    }
    if (k === "weekend") {
      // Ceremonial entrance for the weekend market.
      for (const d of [-1, 1]) {
        cube(x + d * 0.353, 0.83, z, 0.115, 1.62, 0.16, "#a5251a");
        for (const y of [0.18, 1.14, 1.48])
          cube(x + d * 0.353, y, z, 0.167, 0.09, 0.218, "#edb749");
        cube(x + d * 0.258, 1.1, z + 0.13, 0.108, 0.178, 0.105, "#dc3824");
        light(x + d * 0.258, 1.1, z + 0.19, 0.08, 0.14);
      }
      cube(x, 1.38, z, 0.91, 0.27, 0.22, "#8a251b");
      for (let i = 0; i < 3; i++) {
        const y = 1.54 + i * 0.146;
        cube(x, y, z, 1 - i * 0.17, 0.084, 0.45 - i * 0.08, "#d59636");
        cube(
          x,
          y + 0.06,
          z,
          0.86 - i * 0.17,
          0.077,
          0.37 - i * 0.08,
          "#315d57",
        );
        for (const d of [-1, 1])
          cube(
            x + d * (0.46 - i * 0.085),
            y + 0.06,
            z,
            0.066,
            0.13,
            0.45 - i * 0.08,
            "#e8b753",
          );
      }
      put(c.x, c.z, m.makeScale(0.74, 0.94, 1).setPosition(x, 1.38, z + 0.122));
      return true;
    }
    if (
      [
        "bungalow",
        "resort",
        "poolvilla",
        "beachshop",
        "floating",
        "temple",
        "streetfood",
        "backpack",

        "market",
        "themepark",
      ].includes(k)
    ) {
      cube(x, 0.39, z, 0.72, 0.59, 0.74, "#ddaf75");
      for (let j = 0; j < 5; j++)
        cube(
          x,
          0.74 + j * 0.089,
          z,
          0.99 - j * 0.14,
          0.11,
          0.96 - j * 0.14,
          k === "temple" ? "#df642f" : "#8a563b",
        );
      if (k === "temple") cube(x, 1.32, z, 0.09, 0.45, 0.09, "#ffcb48");
      if (k === "poolvilla")
        cube(x, 0.22, z + 0.43, 0.75, 0.08, 0.18, "#50d4df");
      return true;
    }
    return false;
  }
  // Name boards over the shops: position on the model's front, width and height, by variant.
  const boards: Record<string, [x: number, y: number, z: number, w: number, h: number][]> = {
    shop: [[0, 0.417, 0.246, 0.46, 0.1], [-0.24, 0.347, 0.276, 0.43, 0.085], [-0.1, 0.41, 0.345, 0.46, 0.1]],
    home3: [[-0.24, 0.347, 0.276, 0.43, 0.085], [-0.24, 0.347, 0.276, 0.43, 0.085], [-0.32, 0.345, 0.276, 0.28, 0.075]],
  };
  function board3(name: string, cx: number, cz: number, base: T.Matrix4, v: number) {
    const at = boards[name]?.[v];
    if (at) put(cx, cz, new T.Matrix4().makeScale(at[3] / 0.8, at[4] / 0.2, 1).setPosition(at[0], at[1], at[2]).premultiply(base));
  }
  return {
    draw,
    board: board3,
    clear,
    flush,
    frame(day: number, near: boolean) {
      sig.frame(day);
      display.material.color.setScalar(1.28 - 0.49 * day);
      windows.visible = day < 0.97;
      windows.material.opacity = 1 - day;
      // Screens are self-lit: a little brighter than the scene by day, clearly glowing at night.
      screens.material.color.setScalar(1 + (1 - day) * visual.adGlow);
      neon.visible = day < visual.night.neonFrom;
      neon.material.opacity = Math.min(1, (1 - day) * visual.night.neon);
      skin.night(1 - day);
      for (const sign of signs) {
        sign.visible = near;
        sign.material.color.setScalar(1.7 - day * 0.85);
      }
    },
  };
}
