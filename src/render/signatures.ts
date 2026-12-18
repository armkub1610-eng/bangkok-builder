import * as T from "three";
import { visual } from "../config/balance";

// Signature models: each city building gets its own silhouette and its own lot, so a player can
// name it without reading the label (fire station = red truck bays + drill tower + truck, water
// plant = round tanks + pipes, school = U-shaped block + flagpole + field). Boxes go through the
// caller's pickable cube; round parts (tanks, chimneys, tree crowns, domes) and smoke live here.
type Box = (x: number, y: number, z: number, w: number, h: number, d: number, color: string) => void;
type Light = (x: number, y: number, z: number, w: number, h: number) => void;
const G = 0.11; // top of the lot slab
const paving = "#c9c4b6",
  concrete = "#b9b6ac",
  grass = "#7fb857",
  glass = "#3f5b6b",
  white = "#f3f1ea";
// What a caller may add for models that depend on more than the tile: the road direction and
// neighbours, add-ons, the building tier and which variant to draw.
type Extra = {
  kind?: string;
  v?: number;
  along?: boolean;
  across?: (d: number) => boolean;
  mods?: readonly string[];
  signal?: boolean;
  top?: number;
  w?: number;
  d?: number;
};
// Three variants laid out so that tiles next to each other never get the same one.
export const variant = (x: number, z: number) => (((x + 2 * z) % 3) + 3) % 3;

export function signatures(scene: T.Scene) {
  const cap = visual.signature,
    solid = () => new T.MeshLambertMaterial({ color: "white" }),
    drums = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 18), solid(), cap.drums),
    balls = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), solid(), cap.balls),
    puffs = new T.InstancedMesh(
      new T.SphereGeometry(1, 8, 6),
      new T.MeshBasicMaterial({ color: "#d9d9d6", transparent: true, opacity: 0.55, depthWrite: false }),
      cap.stacks * cap.puffs,
    ),
    m = new T.Matrix4(),
    tint = new T.Color(),
    stacks: [number, number, number][] = [];
  // Boxes drawn since the last clear: past the budget, models leave out their smallest parts.
  let used = 0;
  for (const o of [drums, balls]) o.castShadow = o.receiveShadow = true;
  puffs.frustumCulled = false;
  scene.add(drums, balls, puffs);
  function clear() {
    drums.count = balls.count = puffs.count = 0;
    stacks.length = 0;
    used = 0;
  }
  clear();
  function flush() {
    for (const o of [drums, balls]) {
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
      o.computeBoundingSphere();
      o.computeBoundingBox();
    }
  }
  // Smoke drifts up from each chimney; a puff grows as it rises and shrinks away at the top.
  function frame(day: number) {
    const t = performance.now() / 1000;
    let i = 0;
    for (const [sx, sy, sz] of stacks)
      for (let j = 0; j < cap.puffs; j++) {
        const p = (t * cap.rise + j / cap.puffs + sx * 0.37 + sz * 0.11) % 1,
          size = (0.035 + p * 0.11) * (1 - p * p * p);
        puffs.setMatrixAt(i++, m.makeScale(size, size, size).setPosition(sx + p * 0.22, sy + p * 0.8, sz + p * 0.06));
      }
    puffs.count = i;
    puffs.instanceMatrix.needsUpdate = true;
    puffs.material.opacity = 0.25 + 0.3 * day;
  }
  function draw(k: string, x: number, z: number, n: number, cube: Box, light: Light, o: Extra = {}): boolean {
    // All helpers take offsets from the tile centre and a bottom height, not a centre height.
    const rich = used < cap.fine,
      B = (dx: number, y: number, dz: number, w: number, h: number, d: number, c: string) => {
        used++;
        cube(x + dx, y + h / 2, z + dz, w, h, d, c);
      },
      D = (dx: number, y: number, dz: number, r: number, h: number, c: string) => {
        if (drums.count >= cap.drums) return;
        drums.setColorAt(drums.count, tint.set(c));
        drums.setMatrixAt(drums.count++, m.makeScale(r, h, r).setPosition(x + dx, y + h / 2, z + dz));
      },
      S = (dx: number, y: number, dz: number, r: number, c: string, squash = 1) => {
        if (balls.count >= cap.balls) return;
        balls.setColorAt(balls.count, tint.set(c));
        balls.setMatrixAt(balls.count++, m.makeScale(r, r * squash, r).setPosition(x + dx, y, z + dz));
      },
      lot = (c: string) => B(0, 0, 0, 0.98, G, 0.98, c),
      tree = (dx: number, dz: number, s = 1) => {
        B(dx, G, dz, 0.03 * s, 0.16 * s, 0.03 * s, "#6b4a2f");
        S(dx, G + 0.24 * s, dz, 0.11 * s, ["#4f9a45", "#3f8a4a", "#5fa84c"][(n + Math.round(dx * 10)) % 3], 0.9);
      },
      palm = (dx: number, dz: number, s = 1) => {
        for (let i = 0; i < 4; i++) B(dx + i * 0.012 * s, G + i * 0.09 * s, dz, 0.025 * s, 0.09 * s, 0.025 * s, "#8a6f4a");
        for (const [ox, oz] of [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]]) S(dx + 0.04 * s + ox * s, G + 0.36 * s, dz + oz * s, 0.09 * s, "#3f8a4a", 0.28);
        S(dx + 0.04 * s, G + 0.38 * s, dz, 0.05 * s, "#4f9a45", 0.6);
      },
      // A window on the front face: dark glass by day, lit at night.
      win = (dx: number, y: number, dz: number, w: number, h: number) => {
        B(dx, y, dz, w, h, 0.012, glass);
        if ((n + Math.round((dx + y) * 20)) % 3) light(x + dx, y + h / 2, z + dz + 0.01, w * 0.9, h * 0.85);
      },
      // A vehicle parked along the road in front.
      car = (dx: number, dz: number, body: string, len = 0.26, cab = "#cfd8dc", high = 0.09) => {
        B(dx, G + 0.02, dz, len, high, 0.12, body);
        B(dx - len * 0.12, G + 0.02 + high, dz, len * 0.5, 0.05, 0.11, cab);
        for (const s of [-1, 1]) B(dx + s * len * 0.32, G, dz, 0.05, 0.035, 0.13, "#22272b");
      },
      flag = (dx: number, dz: number) => {
        B(dx, G, dz, 0.014, 0.62, 0.014, "#d9d9d6");
        for (const [i, c] of ["#c8102e", "#ffffff", "#1c2f6b", "#1c2f6b", "#ffffff", "#c8102e"].entries())
          B(dx + 0.065, G + 0.5 + i * 0.018, dz, 0.12, 0.018, 0.006, c);
      },
      fence = (c: string, h = 0.1) => {
        B(0, G, -0.47, 0.96, h, 0.02, c);
        for (const s of [-1, 1]) B(s * 0.47, G, 0, 0.02, h, 0.96, c);
      },
      // A striped chimney with smoke.
      stack = (dx: number, dz: number, r: number, h: number, a = "#d9d6cf", b = "#c8372d") => {
        const parts = 5;
        for (let i = 0; i < parts; i++) D(dx, G + (i * h) / parts, dz, r * (1 - i * 0.06), h / parts, i % 2 ? b : a);
        if (stacks.length < cap.stacks) stacks.push([x + dx, G + h + 0.03, z + dz]);
      },
      // Green cross used for health buildings.
      cross = (dx: number, y: number, dz: number, s: number) => {
        B(dx, y, dz, s, s / 3, 0.02, "#1f9d55");
        B(dx, y - s / 3, dz, s / 3, s, 0.02, "#1f9d55");
      };
    switch (k) {
      case "police": {
        lot(paving);
        B(0, G, -0.08, 0.42, 0.4, 0.4, white);
        B(0, G + 0.27, -0.08, 0.44, 0.07, 0.42, "#2b4a9b");
        B(0, G + 0.4, -0.06, 0.52, 0.05, 0.5, "#2b4a9b");
        B(-0.05, G + 0.45, -0.06, 0.08, 0.04, 0.06, "#e53b2f");
        B(0.05, G + 0.45, -0.06, 0.08, 0.04, 0.06, "#2f7be5");
        win(0.08, G + 0.14, 0.125, 0.2, 0.12);
        B(-0.12, G, 0.125, 0.1, 0.24, 0.012, "#51606b");
        for (const s of [-1, 1]) {
          B(s * 0.36, G, 0.38, 0.05, 0.1, 0.05, "#ff7a1a");
          B(s * 0.36, G + 0.05, 0.38, 0.052, 0.02, 0.052, white);
        }
        B(0.3, G, 0.2, 0.06, 0.08, 0.2, "#2b4a9b");
        B(0.3, G + 0.08, 0.14, 0.07, 0.04, 0.05, "#20252a");
        tree(-0.36, -0.34);
        return true;
      }
      case "station": {
        lot(paving);
        fence("#dcd8cc", 0.08);
        B(0, G, -0.14, 0.8, 0.62, 0.5, white);
        B(0, G + 0.27, -0.14, 0.82, 0.05, 0.52, "#2b4a9b");
        B(0, G + 0.62, -0.14, 0.86, 0.06, 0.56, "#2b4a9b");
        B(0, G + 0.3, 0.17, 0.42, 0.04, 0.16, "#2b4a9b");
        for (const dx of [-0.18, -0.06, 0.06, 0.18]) B(dx, G, 0.22, 0.03, 0.3, 0.03, white);
        B(0, G, 0.26, 0.46, 0.03, 0.1, concrete);
        for (const dx of [-0.3, 0.3]) for (const y of [0.1, 0.4]) win(dx, G + y, 0.115, 0.16, 0.12);
        for (const dx of [-0.1, 0.1]) win(dx, G + 0.4, 0.115, 0.12, 0.12);
        B(0.3, G + 0.68, -0.26, 0.02, 0.5, 0.02, "#9aa3a8");
        B(0.3, G + 1.18, -0.26, 0.04, 0.03, 0.04, "#e53b2f");
        B(0.3, G + 0.95, -0.26, 0.14, 0.012, 0.012, "#9aa3a8");
        flag(-0.38, 0.3);
        for (const dx of [-0.16, 0.2]) {
          car(dx, 0.4, white, 0.24);
          B(dx - 0.03, G + 0.165, 0.4, 0.05, 0.02, 0.09, n % 2 ? "#e53b2f" : "#2f7be5");
          B(dx, G + 0.05, 0.4, 0.245, 0.02, 0.125, "#8b1d24");
        }
        return true;
      }
      case "fire": {
        lot(paving);
        B(-0.1, G, -0.12, 0.5, 0.42, 0.44, "#c63a2c");
        B(-0.1, G + 0.42, -0.12, 0.56, 0.05, 0.5, white);
        B(-0.1, G, 0.105, 0.34, 0.3, 0.012, "#e9e6de");
        for (const y of [0.08, 0.16, 0.24]) B(-0.1, G + y, 0.11, 0.34, 0.01, 0.012, "#b9b6ac");
        D(0.3, G, -0.2, 0.11, 0.4, "#c63a2c");
        S(0.3, G + 0.4, -0.2, 0.11, "#d9d6cf", 0.4);
        for (const dx of [0.22, 0.36]) {
          D(dx, G, 0.3, 0.03, 0.12, "#d6262b");
          S(dx, G + 0.13, 0.3, 0.035, "#d6262b");
          B(dx, G + 0.06, 0.3, 0.1, 0.025, 0.025, "#d6262b");
        }
        D(-0.3, G + 0.1, 0.3, 0.08, 0.04, "#d9a441");
        B(-0.3, G, 0.3, 0.02, 0.14, 0.1, "#51606b");
        return true;
      }
      case "brigade": {
        lot(paving);
        B(-0.1, G, -0.16, 0.74, 0.46, 0.5, "#c63a2c");
        B(-0.1, G + 0.46, -0.16, 0.78, 0.06, 0.54, white);
        for (const dx of [-0.34, -0.1, 0.14]) {
          B(dx, G, 0.095, 0.2, 0.34, 0.012, "#ecebe6");
          B(dx, G + 0.2, 0.1, 0.16, 0.06, 0.012, glass);
        }
        // Drill tower.
        B(0.38, G, -0.3, 0.17, 1.15, 0.17, "#e8e2d6");
        for (const y of [0.3, 0.6, 0.9]) B(0.38, G + y, -0.3, 0.18, 0.04, 0.18, "#c63a2c");
        B(0.38, G + 1.15, -0.3, 0.22, 0.05, 0.22, "#c63a2c");
        for (const y of [0.4, 0.7, 1]) win(0.38, G + y, -0.21, 0.08, 0.1);
        // Fire truck leaving the bay.
        B(-0.1, G + 0.03, 0.34, 0.4, 0.13, 0.14, "#d6262b");
        B(-0.25, G + 0.16, 0.34, 0.1, 0.06, 0.13, "#d6262b");
        B(-0.28, G + 0.1, 0.34, 0.05, 0.07, 0.142, glass);
        B(-0.03, G + 0.17, 0.34, 0.3, 0.02, 0.05, "#e9e6de");
        B(-0.25, G + 0.22, 0.34, 0.05, 0.02, 0.08, "#2f7be5");
        for (const dx of [-0.24, -0.02, 0.06]) B(dx, G, 0.34, 0.06, 0.05, 0.15, "#22272b");
        flag(0.4, 0.36);
        return true;
      }
      case "clinic": {
        lot(paving);
        B(-0.06, G, -0.14, 0.72, 0.36, 0.5, white);
        B(-0.06, G + 0.36, -0.14, 0.76, 0.05, 0.54, "#8fcfb0");
        B(-0.06, G + 0.26, 0.115, 0.72, 0.04, 0.012, "#1f9d55");
        B(-0.16, G + 0.27, 0.2, 0.3, 0.03, 0.18, "#8fcfb0");
        for (const dx of [-0.28, -0.04]) B(dx, G, 0.27, 0.02, 0.27, 0.02, "#d9d9d6");
        B(-0.16, G, 0.115, 0.14, 0.22, 0.012, "#9fd3e6");
        for (const dx of [-0.34, 0.06, 0.2]) win(dx, G + 0.1, 0.115, 0.1, 0.12);
        B(0.14, G + 0.42, 0.06, 0.24, 0.24, 0.03, white);
        cross(0.14, G + 0.58, 0.08, 0.18);
        B(-0.16, G, 0.33, 0.2, 0.02, 0.12, concrete);
        // Ambulance.
        car(0.24, 0.38, white, 0.26, white, 0.11);
        B(0.24, G + 0.07, 0.38, 0.265, 0.02, 0.125, "#1f9d55");
        B(0.2, G + 0.18, 0.38, 0.04, 0.02, 0.08, "#e53b2f");
        tree(0.4, -0.38, 0.9);
        return true;
      }
      case "hospital": {
        lot(paving);
        B(-0.14, G, -0.16, 0.56, 1.3, 0.46, white);
        for (let f = 0; f < 6; f++) {
          B(-0.14, G + 0.14 + f * 0.2, 0.075, 0.5, 0.09, 0.012, glass);
          if ((n + f) % 2) light(x - 0.14, G + 0.185 + f * 0.2, z + 0.085, 0.46, 0.07);
        }
        B(-0.14, G + 1.3, -0.16, 0.6, 0.05, 0.5, "#cfd8dc");
        // Helipad with an H.
        D(-0.14, G + 1.35, -0.16, 0.2, 0.03, "#5d8f79");
        for (const s of [-1, 1]) B(-0.14 + s * 0.06, G + 1.38, -0.16, 0.025, 0.006, 0.16, white);
        B(-0.14, G + 1.38, -0.16, 0.12, 0.006, 0.025, white);
        // Low emergency wing with a red canopy.
        B(0.28, G, -0.1, 0.34, 0.4, 0.5, "#e9e6de");
        B(0.28, G + 0.4, -0.1, 0.38, 0.04, 0.54, "#8fcfb0");
        B(0.28, G + 0.24, 0.24, 0.36, 0.05, 0.2, "#d6262b");
        for (const dx of [0.13, 0.43]) B(dx, G, 0.32, 0.02, 0.24, 0.02, "#d9d9d6");
        B(-0.14, G + 0.98, 0.08, 0.26, 0.26, 0.02, white);
        cross(-0.14, G + 1.15, 0.095, 0.2);
        car(0.26, 0.4, white, 0.26, white, 0.11);
        B(0.26, G + 0.07, 0.4, 0.265, 0.02, 0.125, "#1f9d55");
        tree(-0.4, 0.36, 0.9);
        tree(-0.2, 0.38, 0.75);
        return true;
      }
      case "school":
      case "secondary": {
        const high = k === "secondary",
          wall = high ? "#f1ead8" : "#f6dfa0",
          roof = high ? "#3f6f9c" : "#b8442f",
          floors = high ? 3 : 2,
          hgt = floors * 0.2;
        lot(grass);
        // U-shaped block around a yard (the primary school) or an L with a court (secondary).
        B(0, G, -0.34, 0.9, hgt, 0.2, wall);
        B(0, G + hgt, -0.34, 0.94, 0.05, 0.24, roof);
        B(-0.36, G, -0.06, 0.18, hgt, 0.4, wall);
        B(-0.36, G + hgt, -0.06, 0.22, 0.05, 0.44, roof);
        if (!high) {
          B(0.36, G, -0.06, 0.18, hgt, 0.4, wall);
          B(0.36, G + hgt, -0.06, 0.22, 0.05, 0.44, roof);
        }
        for (let f = 0; f < floors; f++) {
          for (const dx of [-0.18, -0.06, 0.06, 0.18]) win(dx, G + 0.06 + f * 0.2, -0.235, 0.09, 0.09);
          B(0, G + f * 0.2, -0.22, 0.56, 0.012, 0.04, "#d9d2bf");
        }
        B(0, G, 0.02, high ? 0.3 : 0.5, 0.012, 0.34, "#d8cfb8");
        flag(high ? -0.16 : 0, 0.02);
        if (high) {
          // Basketball court.
          B(0.22, G, 0.08, 0.44, 0.012, 0.56, "#d9783f");
          B(0.22, G + 0.012, 0.08, 0.4, 0.004, 0.012, white);
          for (const s of [-1, 1]) {
            B(0.22, G, 0.08 + s * 0.26, 0.012, 0.2, 0.012, "#51606b");
            B(0.22, G + 0.16, 0.08 + s * 0.25, 0.09, 0.06, 0.012, white);
          }
        } else {
          // Football field strip with goals.
          B(0, G, 0.34, 0.8, 0.012, 0.22, "#5fa84c");
          B(0, G + 0.012, 0.34, 0.012, 0.004, 0.22, white);
          for (const s of [-1, 1]) B(s * 0.39, G, 0.34, 0.012, 0.07, 0.1, white);
        }
        tree(0.42, 0.42, 0.8);
        return true;
      }
      case "university": {
        lot(grass);
        B(0, G, 0.3, 0.3, 0.012, 0.38, "#d8cfb8");
        B(0, G, -0.16, 0.86, 0.42, 0.4, "#ead9bd");
        B(0, G + 0.42, -0.16, 0.9, 0.05, 0.44, "#9a6a52");
        for (const dx of [-0.2, -0.1, 0, 0.1, 0.2]) B(dx, G + 0.04, 0.07, 0.035, 0.34, 0.035, white);
        B(0, G, 0.08, 0.52, 0.04, 0.1, concrete);
        for (const [i, w] of [0.56, 0.42, 0.26].entries()) B(0, G + 0.38 + i * 0.05, 0.07, w, 0.05, 0.06, white);
        // Pitched roof over the main hall.
        for (const [i, d] of [0.4, 0.28, 0.16, 0.06].entries()) B(0, G + 0.47 + i * 0.04, -0.16, 0.9, 0.04, d, "#9a6a52");
        // Clock tower.
        B(0.36, G, -0.3, 0.14, 0.95, 0.14, "#ead9bd");
        B(0.36, G + 0.74, -0.225, 0.08, 0.08, 0.012, white);
        B(0.36, G + 0.95, -0.3, 0.18, 0.04, 0.18, "#9a6a52");
        B(0.36, G + 0.99, -0.3, 0.08, 0.1, 0.08, "#9a6a52");
        for (const dx of [-0.34, 0.34]) for (const y of [0.1, 0.26]) win(dx, G + y, 0.045, 0.12, 0.09);
        for (const [dx, dz] of [[-0.36, 0.3], [-0.2, 0.4], [0.3, 0.36]]) tree(dx, dz, 0.9);
        return true;
      }
      case "plant": {
        lot(concrete);
        fence("#8f999d", 0.07);
        // Round clarifier tanks with a scraper bridge.
        for (const [dx, dz] of [[-0.22, 0.16], [0.24, 0.16]]) {
          D(dx, G, dz, 0.2, 0.12, "#c9c6ba");
          D(dx, G + 0.105, dz, 0.175, 0.02, "#3fa7c9");
          B(dx, G + 0.13, dz, 0.4, 0.02, 0.03, "#8f999d");
          D(dx, G + 0.12, dz, 0.025, 0.06, "#8f999d");
        }
        B(-0.2, G, -0.28, 0.42, 0.3, 0.26, "#e6ecef");
        B(-0.2, G + 0.3, -0.28, 0.46, 0.05, 0.3, "#2f7f9c");
        win(-0.2, G + 0.12, -0.145, 0.26, 0.1);
        // Elevated water tower.
        for (const [dx, dz] of [[0.2, -0.36], [0.36, -0.36], [0.2, -0.2], [0.36, -0.2]]) B(dx, G, dz, 0.02, 0.5, 0.02, "#8f999d");
        D(0.28, G + 0.5, -0.28, 0.14, 0.2, "#3f8fc0");
        S(0.28, G + 0.7, -0.28, 0.14, "#3f8fc0", 0.35);
        B(0.02, G + 0.03, -0.06, 0.6, 0.05, 0.05, "#3fa7c9");
        B(0.02, G + 0.03, -0.14, 0.05, 0.05, 0.2, "#3fa7c9");
        return true;
      }
      case "solar": {
        lot("#8fae62");
        fence("#8f999d", 0.06);
        for (let row = 0; row < 4; row++) {
          const dz = -0.34 + row * 0.2;
          for (const dx of [-0.36, 0.2]) B(dx, G, dz, 0.016, 0.1 + 0.02, 0.016, "#9aa3a8");
          // Tilted look: a low front strip and a higher back strip.
          B(-0.08, G + 0.07, dz + 0.035, 0.66, 0.012, 0.07, "#1d3f7a");
          B(-0.08, G + 0.1, dz - 0.035, 0.66, 0.012, 0.07, "#24509a");
          for (let i = -3; i <= 3; i++) B(-0.08 + i * 0.094, G + 0.113, dz - 0.035, 0.006, 0.002, 0.07, "#9fc3ea");
        }
        B(0.38, G, -0.3, 0.12, 0.16, 0.2, "#e6ecef");
        B(0.38, G + 0.16, -0.3, 0.14, 0.02, 0.22, "#51606b");
        B(0.38, G, 0.1, 0.02, 0.4, 0.02, "#765a41");
        return true;
      }
      case "gas": {
        lot(concrete);
        B(-0.14, G, -0.18, 0.6, 0.42, 0.42, "#cfd4d6");
        B(-0.14, G + 0.3, -0.18, 0.62, 0.05, 0.44, "#2f7f9c");
        for (const [i, w] of [0.62, 0.46, 0.3].entries()) B(-0.14, G + 0.42 + i * 0.04, -0.18, w, 0.04, 0.44, "#aeb4b8");
        stack(0.26, -0.32, 0.055, 1.1);
        stack(0.4, -0.32, 0.055, 1.1);
        // Gas sphere on legs and yellow pipes.
        for (const [dx, dz] of [[0.24, 0.04], [0.4, 0.04], [0.24, 0.2], [0.4, 0.2]]) B(dx, G, dz, 0.016, 0.12, 0.016, "#8f999d");
        S(0.32, G + 0.22, 0.12, 0.13, white);
        B(0.1, G + 0.1, 0.12, 0.34, 0.03, 0.03, "#e2b93b");
        B(-0.06, G + 0.1, 0.07, 0.03, 0.03, 0.12, "#e2b93b");
        // Transformers.
        for (const dx of [-0.36, -0.2, -0.04]) {
          B(dx, G, 0.34, 0.1, 0.1, 0.1, "#7f8a8f");
          for (const s of [-1, 1]) B(dx + s * 0.025, G + 0.1, 0.34, 0.012, 0.06, 0.012, "#d9d6cf");
        }
        B(-0.2, G + 0.2, 0.34, 0.44, 0.006, 0.006, "#22272b");
        return true;
      }
      case "sewage": {
        lot(concrete);
        for (const [dx, dz] of [[-0.24, -0.22], [0.2, -0.22]]) {
          D(dx, G, dz, 0.2, 0.1, "#b9b6ac");
          D(dx, G + 0.085, dz, 0.175, 0.02, "#6f7f4f");
          B(dx, G + 0.11, dz, 0.4, 0.02, 0.025, "#8f999d");
        }
        // Aeration basins with foam.
        for (const dx of [-0.26, 0.02]) {
          B(dx, G, 0.24, 0.26, 0.08, 0.4, "#b9b6ac");
          B(dx, G + 0.075, 0.24, 0.22, 0.01, 0.36, "#7f9a6a");
          for (const dz of [0.12, 0.24, 0.36]) B(dx, G + 0.086, dz, 0.16, 0.004, 0.03, "#dfe6d9");
        }
        // Egg-shaped digesters: the tall part of the silhouette.
        for (const dz of [0.12, 0.36]) {
          D(0.34, G, dz, 0.1, 0.34, "#8f9a6a");
          S(0.34, G + 0.34, dz, 0.1, "#8f9a6a", 0.9);
          D(0.34, G + 0.42, dz, 0.02, 0.05, "#51606b");
        }
        B(0.34, G + 0.44, 0.24, 0.02, 0.012, 0.24, "#51606b");
        B(-0.02, G + 0.03, 0.0, 0.7, 0.04, 0.04, "#5d8f79");
        return true;
      }
      case "pump": {
        lot(concrete);
        B(-0.16, G, -0.2, 0.5, 0.34, 0.4, "#e6ecef");
        B(-0.16, G + 0.34, -0.2, 0.54, 0.05, 0.44, "#2f6fb5");
        win(-0.16, G + 0.14, 0.005, 0.3, 0.1);
        // Three big pumps with pipes diving into an outfall channel.
        for (const dx of [-0.3, -0.1, 0.1]) {
          D(dx, G, 0.2, 0.06, 0.16, "#3f9a6a");
          D(dx, G + 0.16, 0.2, 0.035, 0.05, "#2b6f4c");
          B(dx, G + 0.08, 0.31, 0.06, 0.06, 0.2, "#3f8fc0");
        }
        B(-0.1, G, 0.42, 0.62, 0.03, 0.1, "#3fa7c9");
        B(0.34, G, 0.0, 0.2, 0.05, 0.9, "#3fa7c9");
        B(0.34, G + 0.05, -0.2, 0.24, 0.16, 0.03, "#8f999d");
        B(0.34, G + 0.05, -0.2, 0.2, 0.12, 0.034, "#51606b");
        return true;
      }
      case "bin": {
        lot(paving);
        B(0, G, -0.1, 0.7, 0.02, 0.5, concrete);
        for (const dx of [-0.32, 0.32]) B(dx, G, -0.1, 0.02, 0.36, 0.02, "#51606b");
        B(0, G + 0.36, -0.1, 0.74, 0.03, 0.4, "#5d8f79");
        B(0, G, -0.3, 0.66, 0.26, 0.02, "#8f999d");
        for (const [i, c] of ["#2f9a4a", "#e2b93b", "#2f6fb5", "#d6262b"].entries()) {
          B(-0.225 + i * 0.15, G + 0.02, -0.1, 0.11, 0.16, 0.12, c);
          B(-0.225 + i * 0.15, G + 0.18, -0.1, 0.12, 0.02, 0.13, "#22272b");
        }
        for (const [dx, c] of [[-0.2, "#22272b"], [0.1, "#3a4a3a"]] as [number, string][]) S(dx, G + 0.04, 0.22, 0.06, c, 0.8);
        tree(0.4, 0.38, 0.8);
        return true;
      }
      case "truck": {
        lot(paving);
        for (const [dx, dz] of [[-0.42, -0.4], [0.42, -0.4], [-0.42, 0.0], [0.42, 0.0]]) B(dx, G, dz, 0.03, 0.4, 0.03, "#51606b");
        B(0, G + 0.4, -0.2, 0.92, 0.04, 0.5, "#5d8f79");
        for (const dz of [-0.28, 0.3]) {
          // Garbage truck: white cab, green compactor body.
          B(0.06, G + 0.03, dz, 0.36, 0.17, 0.15, "#2f9a4a");
          B(0.22, G + 0.08, dz, 0.06, 0.14, 0.16, "#247a3a");
          B(-0.2, G + 0.03, dz, 0.13, 0.13, 0.15, white);
          B(-0.24, G + 0.1, dz, 0.05, 0.05, 0.152, glass);
          for (const dx of [-0.2, 0.02, 0.14]) B(dx, G, dz, 0.06, 0.045, 0.16, "#22272b");
        }
        D(0.38, G, 0.34, 0.05, 0.12, "#d6262b");
        return true;
      }
      case "transfer": {
        lot(concrete);
        // Tall open shed with a tipping ramp.
        for (const [dx, dz] of [[-0.44, -0.42], [0.1, -0.42], [-0.44, 0.1], [0.1, 0.1]]) B(dx, G, dz, 0.035, 0.6, 0.035, "#7f8a8f");
        B(-0.17, G + 0.6, -0.16, 0.62, 0.04, 0.6, "#5d8f79");
        B(-0.17, G + 0.64, -0.16, 0.4, 0.04, 0.6, "#4f7f69");
        for (const [i, h] of [0.04, 0.09, 0.14].entries()) B(-0.36 + i * 0.12, G, 0.3, 0.12, h, 0.26, "#aeb4b8");
        B(-0.02, G, 0.3, 0.14, 0.14, 0.26, "#aeb4b8");
        for (const [dx, dz, c] of [[0.3, -0.3, "#2f9a4a"], [0.3, -0.06, "#2f6fb5"], [0.3, 0.18, "#a8552f"]] as [number, number, string][]) {
          B(dx, G, dz, 0.3, 0.16, 0.18, c);
          for (const s of [-1, 0, 1]) B(dx + s * 0.1, G, dz + 0.092, 0.012, 0.16, 0.006, "#22272b");
        }
        B(-0.1, G + 0.14, 0.3, 0.2, 0.1, 0.13, "#2f9a4a");
        B(-0.24, G + 0.12, 0.3, 0.09, 0.09, 0.13, white);
        B(-0.17, G, -0.16, 0.4, 0.1, 0.36, "#5a5448");
        S(-0.17, G + 0.1, -0.16, 0.16, "#5a5448", 0.6);
        return true;
      }
      case "recycle": {
        lot(concrete);
        B(-0.14, G, -0.2, 0.6, 0.36, 0.44, "#dfe6d9");
        B(-0.14, G + 0.36, -0.2, 0.64, 0.05, 0.48, "#2f9a4a");
        B(-0.14, G + 0.41, -0.2, 0.4, 0.04, 0.48, "#27803d");
        B(-0.14, G, 0.025, 0.3, 0.26, 0.012, "#51606b");
        // Sorted bales: paper, plastic, cans, glass.
        for (const [i, c] of ["#e9e6de", "#3f8fc0", "#e2b93b", "#5d8f79"].entries())
          for (let lv = 0; lv < 1 + ((n + i) % 2); lv++) B(-0.36 + i * 0.16, G + lv * 0.1, 0.34, 0.13, 0.1, 0.14, c);
        // Conveyor rising into the shed.
        for (let i = 0; i < 4; i++) B(0.26 + i * 0.05, G + i * 0.07, -0.02, 0.07, 0.03, 0.1, "#22272b");
        B(0.34, G, 0.24, 0.16, 0.14, 0.16, "#3f8fc0");
        // Recycling sign: three green blocks in a ring.
        B(-0.14, G + 0.5, 0.03, 0.16, 0.16, 0.02, white);
        for (const [dx, dy] of [[0, 0.05], [-0.04, -0.03], [0.04, -0.03]]) B(-0.14 + dx, G + 0.56 + dy, 0.045, 0.04, 0.04, 0.01, "#2f9a4a");
        return true;
      }
      case "burn": {
        lot(concrete);
        B(-0.14, G, -0.14, 0.62, 0.56, 0.5, "#cfd4d6");
        B(-0.14, G + 0.4, 0.115, 0.62, 0.05, 0.012, "#e2783b");
        for (const [i, dx] of [-0.36, -0.14, 0.08].entries()) {
          B(dx, G + 0.56, -0.14, 0.2, 0.06 + (i % 2) * 0.02, 0.5, "#aeb4b8");
          B(dx + 0.08, G + 0.56, -0.14, 0.04, 0.12, 0.5, "#9fc3d9");
        }
        stack(0.34, -0.3, 0.07, 1.3, "#d9d6cf", "#e2783b");
        B(0.2, G + 0.3, -0.3, 0.14, 0.05, 0.05, "#8f999d");
        // Tipping hall door, a truck and the power line out.
        B(-0.24, G, 0.115, 0.22, 0.3, 0.012, "#51606b");
        B(0.06, G + 0.03, 0.36, 0.3, 0.14, 0.14, "#2f9a4a");
        B(-0.14, G + 0.03, 0.36, 0.11, 0.11, 0.14, white);
        for (const dx of [-0.14, 0.12]) B(dx, G, 0.36, 0.06, 0.04, 0.15, "#22272b");
        B(0.4, G, 0.2, 0.02, 0.5, 0.02, "#765a41");
        B(0.4, G + 0.44, 0.2, 0.14, 0.012, 0.012, "#765a41");
        return true;
      }
      case "dump": {
        lot("#8a7a5a");
        fence("#6b5b45", 0.06);
        for (const [dx, dz, r, c] of [[-0.2, -0.16, 0.26, "#7a6a4f"], [0.2, -0.2, 0.2, "#6f6a5a"], [0.1, 0.12, 0.17, "#857558"], [-0.3, 0.2, 0.12, "#6a7a55"]] as [number, number, number, string][])
          S(dx, G, dz, r, c, 0.75);
        // Scattered rubbish.
        for (let i = 0; i < 14; i++) {
          const a = (n + i * 53) % 97, b = (n * 7 + i * 31) % 89;
          B(-0.4 + (a / 97) * 0.8, G + 0.02 + ((a + b) % 9) * 0.012, -0.4 + (b / 89) * 0.6, 0.03, 0.02, 0.03, ["#e9e6de", "#3f8fc0", "#d6262b", "#e2b93b", "#22272b"][i % 5]);
        }
        // Bulldozer.
        B(0.26, G + 0.02, 0.36, 0.2, 0.08, 0.12, "#e2b93b");
        B(0.3, G + 0.1, 0.36, 0.09, 0.08, 0.1, "#e2b93b");
        B(0.14, G, 0.36, 0.02, 0.1, 0.16, "#51606b");
        for (const s of [-1, 1]) B(0.26, G, 0.36 + s * 0.065, 0.22, 0.04, 0.03, "#22272b");
        return true;
      }
      case "depot": {
        lot("#8f9396");
        for (const dx of [-0.44, 0, 0.44]) for (const dz of [-0.42, 0.06]) B(dx, G, dz, 0.03, 0.34, 0.03, "#7f8a8f");
        B(0, G + 0.34, -0.26, 0.94, 0.04, 0.4, "#d9d6cf");
        B(0, G + 0.38, -0.26, 0.94, 0.02, 0.14, "#aeb4b8");
        // Red-cream buses nosing out from under the canopy.
        for (const [i, dx] of [-0.3, -0.08, 0.14].entries()) {
          const dz = -0.16 + (i === 1 ? 0.2 : 0.06);
          B(dx, G + 0.03, dz, 0.14, 0.09, 0.42, "#c8372d");
          B(dx, G + 0.12, dz, 0.14, 0.07, 0.42, "#f1e6c8");
          B(dx, G + 0.19, dz, 0.12, 0.012, 0.38, "#e9e6de");
          B(dx, G + 0.11, dz + 0.212, 0.12, 0.06, 0.006, glass);
          for (const o of [-0.14, 0.14]) B(dx, G, dz + o, 0.15, 0.04, 0.06, "#22272b");
        }
        B(0.36, G, 0.3, 0.2, 0.2, 0.24, white);
        B(0.36, G + 0.2, 0.3, 0.24, 0.03, 0.28, "#c8372d");
        for (const dx of [-0.3, -0.1]) {
          B(dx, G, 0.34, 0.05, 0.12, 0.04, "#e2b93b");
          B(dx, G + 0.12, 0.34, 0.07, 0.02, 0.06, "#51606b");
        }
        return true;
      }
      case "parking": {
        lot(paving);
        const tones = ["#d6262b", "#e9e6de", "#3f8fc0", "#22272b", "#e2b93b", "#5d8f79"];
        for (let f = 0; f < 4; f++) {
          const y = G + f * 0.22;
          B(-0.06, y + 0.18, -0.04, 0.8, 0.04, 0.78, "#cfcabd");
          B(-0.06, y + 0.22, 0.345, 0.8, 0.05, 0.012, "#b9b6ac");
          for (const dx of [-0.44, -0.06, 0.32]) B(dx, y, 0.33, 0.035, 0.18, 0.035, "#b9b6ac");
          for (let i = 0; i < 4; i++)
            if ((n + f * 3 + i) % 4) B(-0.34 + i * 0.18, y + (f ? 0.0 : 0.02), 0.22, 0.1, 0.07, 0.18, tones[(n + f + i * 2) % tones.length]);
        }
        B(-0.06, G, -0.2, 0.78, 0.84, 0.44, "#bdb8aa");
        for (let i = 0; i < 4; i++)
          if ((n + i) % 3) B(-0.34 + i * 0.18, G + 0.92, 0.0, 0.1, 0.07, 0.18, tones[(n + i) % tones.length]);
        // Ramp tower and a blue P sign.
        D(0.4, G, -0.36, 0.09, 0.92, "#aeb4b8");
        B(0.4, G + 0.5, 0.36, 0.16, 0.2, 0.03, "#2f6fb5");
        B(0.385, G + 0.54, 0.38, 0.03, 0.12, 0.006, white);
        B(0.405, G + 0.62, 0.38, 0.05, 0.04, 0.006, white);
        B(0.4, G, 0.36, 0.02, 0.5, 0.02, "#51606b");
        return true;
      }
      case "market": {
        lot(paving);
        const tones = ["#d6262b", "#2f6fb5", "#e2b93b", "#2f9a4a", "#e2783b"];
        // Tin-roofed hall over rows of stalls with striped awnings.
        for (const dx of [-0.42, 0.42]) for (const dz of [-0.4, 0.1]) B(dx, G, dz, 0.03, 0.4, 0.03, "#7f8a8f");
        B(0, G + 0.4, -0.15, 0.9, 0.03, 0.56, "#b9c0c4");
        B(0, G + 0.43, -0.15, 0.9, 0.04, 0.3, "#aeb4b8");
        B(0, G + 0.47, -0.15, 0.9, 0.03, 0.1, "#9aa3a8");
        for (let row = 0; row < 3; row++)
          for (let i = 0; i < 4; i++) {
            const dx = -0.33 + i * 0.22, dz = -0.34 + row * 0.3;
            B(dx, G, dz, 0.16, 0.08, 0.1, "#a9784a");
            B(dx, G + 0.08, dz, 0.14, 0.03, 0.08, ["#e2783b", "#5fa84c", "#d6262b", "#f1e6c8"][(n + i + row) % 4]);
            if (row === 2) {
              for (const s of [-1, 1]) B(dx + s * 0.08, G, dz + 0.08, 0.012, 0.2, 0.012, "#51606b");
              for (let st = 0; st < 4; st++) B(dx - 0.06 + st * 0.04, G + 0.2, dz + 0.05, 0.04, 0.012, 0.16, st % 2 ? white : tones[(n + i) % tones.length]);
            }
          }
        for (const dx of [-0.42, 0.4]) {
          D(dx, G, 0.4, 0.04, 0.08, "#3f8fc0");
          B(dx * 0.6, G, 0.42, 0.08, 0.06, 0.06, "#a9784a");
        }
        return true;
      }
      case "rowhouse": {
        lot(paving);
        const tones = ["#e8c9a0", "#bfd9cf", "#e6b8a8", "#d9d2b0", "#b8cbe0"];
        for (let i = 0; i < 3; i++) {
          const dx = -0.31 + i * 0.31,
            floors = 3 + ((n + i) % 2),
            hgt = floors * 0.22,
            wall = tones[(n + i * 2) % tones.length];
          B(dx, G, -0.1, 0.29, hgt, 0.6, wall);
          B(dx, G + hgt, -0.1, 0.3, 0.03, 0.62, "#8f8478");
          B(dx, G, 0.205, 0.22, 0.16, 0.012, "#51606b");
          for (let st = 0; st < 3; st++) B(dx - 0.09 + st * 0.09, G + 0.18, 0.27, 0.09, 0.012, 0.14, st % 2 ? white : ["#d6262b", "#2f9a4a", "#2f6fb5"][(n + i) % 3]);
          for (let f = 1; f < floors; f++) {
            win(dx, G + 0.05 + f * 0.22, 0.205, 0.18, 0.1);
            B(dx, G + f * 0.22, 0.22, 0.26, 0.012, 0.05, "#d9d2bf");
            if ((n + i + f) % 2) B(dx + 0.09, G + 0.02 + f * 0.22, 0.24, 0.06, 0.04, 0.04, "#cfd4d6");
          }
          if ((n + i) % 2) D(dx, G + hgt + 0.03, -0.26, 0.05, 0.1, "#3f8fc0");
          else B(dx - 0.06, G + hgt + 0.03, -0.2, 0.1, 0.06, 0.1, "#cfd4d6");
        }
        return true;
      }
      case "crimecourt": {
        lot(paving);
        // Modern criminal court: dark stone block, tall glass slot, wide steps, a prison van.
        for (const [i, w] of [0.7, 0.6].entries()) B(-0.06, G + i * 0.03, 0.2 + (1 - i) * 0.04, w, 0.03, 0.3, concrete);
        B(-0.06, G + 0.06, -0.14, 0.76, 0.8, 0.46, "#6f7a86");
        B(-0.06, G + 0.86, -0.14, 0.8, 0.04, 0.5, "#4a5560");
        B(-0.06, G + 0.06, 0.095, 0.2, 0.74, 0.012, "#5fa3c9");
        light(x - 0.06, G + 0.43, z + 0.105, 0.17, 0.7);
        for (const dx of [-0.32, 0.2]) for (let f = 0; f < 4; f++) B(dx, G + 0.14 + f * 0.18, 0.095, 0.12, 0.05, 0.012, "#2a3238");
        B(-0.06, G + 0.3, 0.2, 0.34, 0.04, 0.2, "#4a5560");
        for (const dx of [-0.2, 0.08]) B(dx, G + 0.06, 0.28, 0.03, 0.24, 0.03, "#4a5560");
        B(0.3, G + 0.02, 0.38, 0.26, 0.13, 0.13, "#3a4650");
        B(0.2, G + 0.09, 0.38, 0.05, 0.05, 0.132, glass);
        for (const dx of [0.22, 0.38]) B(dx, G, 0.38, 0.05, 0.04, 0.14, "#22272b");
        flag(-0.42, 0.4);
        return true;
      }
      case "court": {
        lot(paving);
        const crime = false, wall = "#efe9dc";
        for (const [i, w] of [0.9, 0.8, 0.7].entries()) B(0, G + i * 0.03, 0.18 + (2 - i) * 0.05, w, 0.03, 0.4, concrete);
        B(0, G + 0.09, -0.16, 0.8, crime ? 0.6 : 0.46, 0.44, wall);
        const top = G + 0.09 + (crime ? 0.6 : 0.46);
        for (let i = 0; i < 6; i++) B(-0.3 + i * 0.12, G + 0.09, 0.14, 0.04, top - G - 0.09, 0.04, white);
        B(0, top, -0.04, 0.86, 0.06, 0.7, white);
        for (const [i, w] of [0.7, 0.5, 0.3, 0.12].entries()) B(0, top + 0.06 + i * 0.04, 0.24, w, 0.04, 0.1, wall);
        B(0, G + 0.09, 0.062, 0.14, 0.28, 0.012, "#6b4a2f");
        for (const dx of [-0.28, 0.28]) for (const y of [0.16, 0.36]) win(dx, G + y, 0.062, 0.12, 0.1);
        B(0, top + 0.06, -0.2, 0.3, 0.08, 0.2, crime ? "#5b6b8c" : "#9a6a52");
        flag(-0.42, 0.4);
        tree(0.4, 0.4, 0.8);
        return true;
      }
      case "prison": {
        lot("#a8a498");
        // Perimeter wall, corner watchtowers, a cell block and a heavy gate.
        B(0, G, -0.44, 0.92, 0.3, 0.04, "#8f8f88");
        B(0, G, 0.44, 0.92, 0.3, 0.04, "#8f8f88");
        for (const s of [-1, 1]) B(s * 0.44, G, 0, 0.04, 0.3, 0.92, "#8f8f88");
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            B(sx * 0.42, G, sz * 0.42, 0.12, 0.5, 0.12, "#9a9a92");
            B(sx * 0.42, G + 0.4, sz * 0.42, 0.13, 0.05, 0.13, glass);
            B(sx * 0.42, G + 0.5, sz * 0.42, 0.18, 0.04, 0.18, "#5b6b8c");
          }
        B(0, G + 0.3, 0.44, 0.92, 0.012, 0.05, "#51606b");
        B(0, G, 0.452, 0.2, 0.24, 0.03, "#3a4650");
        B(0, G, -0.08, 0.6, 0.44, 0.4, "#c9c4b6");
        B(0, G + 0.44, -0.08, 0.64, 0.04, 0.44, "#7f8a8f");
        for (const y of [0.1, 0.28]) for (let i = 0; i < 5; i++) B(-0.22 + i * 0.11, G + y, 0.125, 0.05, 0.06, 0.012, "#2a3238");
        B(0, G, 0.26, 0.4, 0.012, 0.22, "#5fa84c");
        return true;
      }
      case "factory":
      case "textile": {
        const tex = k === "textile";
        lot(concrete);
        B(-0.1, G, -0.14, 0.72, 0.4, 0.56, tex ? "#e6dccc" : "#cfd4d6");
        // Saw-tooth roof with north lights.
        for (let i = 0; i < 4; i++) {
          B(-0.37 + i * 0.18, G + 0.4, -0.14, 0.18, 0.05, 0.56, tex ? "#b8442f" : "#7f8a8f");
          B(-0.31 + i * 0.18, G + 0.45, -0.14, 0.06, 0.09, 0.56, tex ? "#b8442f" : "#7f8a8f");
          B(-0.345 + i * 0.18, G + 0.45, -0.14, 0.012, 0.08, 0.5, "#9fc3d9");
        }
        if (!tex) stack(0.38, -0.32, 0.05, 1, "#d9d6cf", "#c8372d");
        else {
          // Dyed cloth hung to dry and rolls of fabric: no chimney on the textile mill.
          for (const s of [-1, 1]) B(0.4, G, -0.2 + s * 0.2, 0.016, 0.4, 0.016, "#7f8a8f");
          for (const [i, c] of ["#d6262b", "#f0c64a", "#2f6fb5", "#e86fb8", "#2f9a4a"].entries()) B(0.4, G + 0.14, -0.36 + i * 0.08, 0.012, 0.25, 0.07, c);
          for (const [i, c] of ["#8a6fd0", "#4fb0a8", "#e2783b"].entries()) D(0.3 + (i % 2) * 0.1, G, 0.2 + i * 0.07, 0.035, 0.14, c);
        }
        for (const dx of [-0.32, -0.1]) B(dx, G, 0.145, 0.16, 0.24, 0.012, "#51606b");
        win(0.14, G + 0.16, 0.145, 0.16, 0.1);
        B(-0.2, G, 0.2, 0.44, 0.06, 0.1, "#aeb4b8");
        // Delivery truck at the dock.
        B(-0.1, G + 0.03, 0.36, 0.3, 0.16, 0.14, tex ? "#e6b8a8" : "#e9e6de");
        B(0.11, G + 0.03, 0.36, 0.1, 0.11, 0.14, "#2f6fb5");
        for (const dx of [-0.18, 0.1]) B(dx, G, 0.36, 0.06, 0.04, 0.15, "#22272b");
        if (!tex) D(0.38, G, 0.08, 0.07, 0.24, "#e2b93b");
        return true;
      }
      case "warehouse": {
        lot(concrete);
        B(0, G, -0.14, 0.92, 0.3, 0.6, "#d9dde0");
        for (const [i, w] of [0.92, 0.7, 0.44, 0.18].entries()) B(0, G + 0.3 + i * 0.035, -0.14, w, 0.035, 0.62, i % 2 ? "#8fa6b3" : "#9fb5c2");
        for (const dx of [-0.3, 0, 0.3]) {
          B(dx, G, 0.165, 0.2, 0.22, 0.012, "#3f6f9c");
          B(dx, G, 0.2, 0.22, 0.05, 0.06, "#aeb4b8");
        }
        // Pallets, crates and a forklift.
        for (const [dx, lv] of [[-0.38, 2], [-0.22, 1], [0.36, 2]]) for (let i = 0; i < lv; i++) B(dx, G + i * 0.09, 0.36, 0.12, 0.09, 0.12, i % 2 ? "#c9a36b" : "#b8894f");
        B(0.06, G + 0.02, 0.38, 0.12, 0.07, 0.08, "#e2b93b");
        B(0.03, G + 0.09, 0.38, 0.06, 0.08, 0.07, "#22272b");
        B(0.13, G, 0.38, 0.012, 0.18, 0.06, "#51606b");
        return true;
      }
      case "mill": {
        lot("#c9b98a");
        // Rice mill: silos, an elevator tower and a drying yard.
        for (const dx of [-0.32, -0.1, 0.12]) {
          D(dx, G, -0.26, 0.105, 0.6, "#d9dde0");
          S(dx, G + 0.6, -0.26, 0.105, "#aeb4b8", 0.5);
          for (const y of [0.15, 0.3, 0.45]) D(dx, G + y, -0.26, 0.108, 0.012, "#9aa3a8");
        }
        B(0.34, G, -0.28, 0.14, 0.9, 0.14, "#b8442f");
        B(0.34, G + 0.9, -0.28, 0.18, 0.04, 0.18, "#8f3a2a");
        B(0.01, G + 0.66, -0.26, 0.66, 0.03, 0.04, "#7f8a8f");
        B(0.2, G, 0.06, 0.44, 0.3, 0.26, "#e6dccc");
        B(0.2, G + 0.3, 0.06, 0.48, 0.05, 0.3, "#b8442f");
        B(-0.24, G, 0.24, 0.4, 0.012, 0.4, "#e2c66b");
        for (const [dx, dz] of [[-0.34, 0.36], [-0.22, 0.38], [-0.28, 0.3]]) B(dx, G, dz, 0.08, 0.05, 0.06, "#e9e0c4");
        return true;
      }
      case "tunnel": {
        lot(concrete);
        fence("#8f999d", 0.06);
        // Drainage tunnel intake: a wide shaft with a grate, gate hoists and an inflow channel.
        D(0, G, -0.06, 0.3, 0.14, "#b9b6ac");
        D(0, G + 0.12, -0.06, 0.25, 0.03, "#22303a");
        for (let i = -3; i <= 3; i++) B(i * 0.07, G + 0.15, -0.06, 0.012, 0.012, 0.48 - Math.abs(i) * 0.05, "#8f999d");
        for (const s of [-1, 1]) B(s * 0.27, G, -0.06, 0.04, 0.5, 0.04, "#2f6fb5");
        B(0, G + 0.5, -0.06, 0.6, 0.05, 0.06, "#2f6fb5");
        B(0, G + 0.3, -0.06, 0.03, 0.2, 0.03, "#51606b");
        B(0, G, 0.36, 0.3, 0.04, 0.24, "#3fa7c9");
        B(-0.36, G, 0.34, 0.16, 0.18, 0.18, "#e6ecef");
        B(-0.36, G + 0.18, 0.34, 0.2, 0.03, 0.22, "#2f6fb5");
        return true;
      }
      case "levee": {
        lot(grass);
        // Earth bank with a flood wall on top and sandbags at its foot.
        for (const [i, w] of [0.7, 0.54, 0.38].entries()) B(0, G + i * 0.07, 0, 0.98, 0.07, w, i === 2 ? "#6fa64f" : "#7fae58");
        B(0, G + 0.21, 0, 0.98, 0.1, 0.07, "#c9c6ba");
        for (let i = -4; i <= 4; i++) B(i * 0.11, G + 0.21, 0, 0.012, 0.1, 0.075, "#aeb4b8");
        for (let i = 0; i < 6; i++) B(-0.38 + i * 0.1, G + (i % 2) * 0.03, 0.4, 0.09, 0.035, 0.06, "#d9cfae");
        B(0, G, -0.44, 0.98, 0.02, 0.1, "#3fa7c9");
        return true;
      }
      case "busstation": {
        lot("#8f9396");
        B(0, G, -0.3, 0.9, 0.3, 0.3, white);
        B(0, G + 0.3, -0.3, 0.94, 0.05, 0.34, "#2f7f9c");
        for (const dx of [-0.3, -0.1, 0.1, 0.3]) win(dx, G + 0.1, -0.145, 0.14, 0.12);
        // Bays with tour coaches.
        for (const [i, dx] of [-0.3, 0, 0.3].entries()) {
          B(dx - 0.14, G, 0.0, 0.02, 0.28, 0.02, "#7f8a8f");
          B(dx, G + 0.28, 0.02, 0.28, 0.03, 0.3, "#d9d6cf");
          const dz = 0.2 + (i === 1 ? 0.06 : 0);
          B(dx, G + 0.03, dz, 0.15, 0.17, 0.44, ["#2f6fb5", "#e9e6de", "#e2783b"][i]);
          B(dx, G + 0.12, dz, 0.152, 0.05, 0.4, glass);
          B(dx, G + 0.12, dz + 0.222, 0.13, 0.07, 0.006, glass);
          for (const o of [-0.15, 0.15]) B(dx, G, dz + o, 0.16, 0.04, 0.06, "#22272b");
        }
        return true;
      }
      case "airport":
      case "cargo": {
        const freight = k === "cargo";
        lot("#9a9d9f");
        // Terminal (or arched cargo hangar), control tower and an aircraft on the apron.
        if (freight) {
          for (const [i, w] of [0.56, 0.5, 0.4, 0.26].entries()) B(-0.18, G + i * 0.09, -0.24, w, 0.09, 0.4, i % 2 ? "#aeb4b8" : "#bfc6ca");
          B(-0.18, G, -0.035, 0.36, 0.22, 0.012, "#3a4650");
          for (const [dx, dz] of [[0.2, 0.42], [0.32, 0.42], [0.42, 0.3]]) B(dx, G, dz, 0.1, 0.08, 0.1, "#c9a36b");
        } else {
          B(-0.1, G, -0.28, 0.76, 0.22, 0.3, "#dfe6ea");
          B(-0.1, G + 0.08, -0.125, 0.72, 0.12, 0.012, "#5fa3c9");
          for (const [i, w] of [0.8, 0.66, 0.46].entries()) B(-0.1, G + 0.22 + i * 0.03, -0.28, w, 0.03, 0.34, white);
          for (const dx of [-0.3, 0.1]) B(dx, G + 0.08, -0.06, 0.05, 0.05, 0.14, "#cfd8dc");
        }
        B(0.38, G, -0.34, 0.08, 0.7, 0.08, "#dfe6ea");
        D(0.38, G + 0.7, -0.34, 0.09, 0.09, "#3f5b6b");
        D(0.38, G + 0.79, -0.34, 0.11, 0.02, white);
        B(0.38, G + 0.81, -0.34, 0.012, 0.1, 0.012, "#c8372d");
        // Aircraft: fuselage along x, wings, tail.
        const body = freight ? "#e2783b" : white, ay = G + 0.06;
        B(-0.08, ay, 0.2, 0.6, 0.08, 0.08, body);
        B(-0.4, ay + 0.01, 0.2, 0.06, 0.06, 0.06, body);
        B(-0.06, ay + 0.02, 0.2, 0.12, 0.02, 0.5, "#cfd8dc");
        B(0.2, ay + 0.04, 0.2, 0.07, 0.02, 0.22, "#cfd8dc");
        B(0.2, ay + 0.08, 0.2, 0.08, 0.12, 0.016, freight ? "#8f3a2a" : "#2f6fb5");
        B(-0.2, ay + 0.05, 0.2, 0.3, 0.02, 0.082, freight ? body : "#3f5b6b");
        for (const s of [-1, 1]) D(-0.05, ay - 0.03, 0.2 + s * 0.13, 0.022, 0.05, "#7f8a8f");
        return true;
      }
      case "farm":
      case "orchid":
      case "shrimp": {
        if (k === "farm") {
          lot("#8a7a52");
          // Flooded paddies between bunds, a stilt farmhouse, haystacks and a buffalo.
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 2; j++) {
              B(-0.31 + i * 0.31, G, -0.2 + j * 0.42, 0.28, 0.02, 0.38, "#6f9a6a");
              for (let r = 0; r < 5; r++) B(-0.42 + i * 0.31 + r * 0.055, G + 0.02, -0.2 + j * 0.42, 0.02, 0.03, 0.34, (n + i + j + r) % 3 ? "#9ccf55" : "#b9d94f");
            }
          for (const [dx, dz] of [[0.3, -0.36], [0.4, -0.36], [0.3, -0.24], [0.4, -0.24]]) B(dx, G, dz, 0.016, 0.1, 0.016, "#6b4a2f");
          B(0.35, G + 0.1, -0.3, 0.16, 0.1, 0.18, "#a9784a");
          for (const [i, w] of [0.22, 0.14, 0.06].entries()) B(0.35, G + 0.2 + i * 0.035, -0.3, w, 0.035, 0.22, "#8a563b");
          S(-0.4, G + 0.02, 0.42, 0.06, "#d9b84f", 1.1);
          S(-0.3, G + 0.02, 0.44, 0.045, "#d9b84f", 1.1);
          B(0.1, G + 0.03, 0.02, 0.09, 0.05, 0.04, "#3a3531");
          B(0.155, G + 0.05, 0.02, 0.03, 0.035, 0.035, "#3a3531");
        } else if (k === "orchid") {
          lot("#7f9a5a");
          // Shade-net houses over benches of orchids.
          for (const dz of [-0.26, 0.2]) {
            for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * 0.4, G, dz + sz * 0.17, 0.016, 0.24, 0.016, "#7f8a8f");
            B(0, G + 0.24, dz, 0.86, 0.012, 0.4, "#2f3a33");
            for (let r = 0; r < 3; r++) {
              B(0, G + 0.06, dz - 0.12 + r * 0.12, 0.78, 0.02, 0.07, "#a9784a");
              for (let i = 0; i < 9; i++) B(-0.36 + i * 0.09, G + 0.08, dz - 0.12 + r * 0.12, 0.04, 0.05, 0.04, ["#b45ad6", "#e86fb8", "#f3f1ea", "#9a4fd0"][(n + i + r) % 4]);
            }
          }
          B(0.38, G, 0.44, 0.14, 0.14, 0.08, "#e6dccc");
        } else {
          lot("#8a8468");
          // Shrimp ponds with paddle-wheel aerators and a feed hut.
          for (const [dx, dz] of [[-0.24, -0.22], [0.24, -0.22], [-0.24, 0.24]]) {
            B(dx, G, dz, 0.42, 0.03, 0.4, "#4fa7b4");
            B(dx, G + 0.03, dz, 0.2, 0.012, 0.012, "#51606b");
            for (const s of [-1, 1]) {
              D(dx + s * 0.1, G + 0.02, dz, 0.035, 0.04, "#e9e6de");
              B(dx + s * 0.1, G + 0.03, dz + 0.06, 0.08, 0.004, 0.06, "#dff3f5");
            }
          }
          B(0.24, G, 0.26, 0.26, 0.2, 0.24, "#c9a36b");
          for (const [i, w] of [0.32, 0.2, 0.08].entries()) B(0.24, G + 0.2 + i * 0.04, 0.26, w, 0.04, 0.3, "#5a7fa0");
          for (const dx of [0.08, 0.4]) D(dx, G, 0.44, 0.03, 0.08, "#3f8fc0");
        }
        return true;
      }
      case "carplant": {
        lot(concrete);
        B(-0.04, G, -0.2, 0.86, 0.34, 0.46, "#e6ecef");
        B(-0.04, G + 0.2, 0.035, 0.86, 0.06, 0.012, "#2f6fb5");
        B(-0.04, G + 0.34, -0.2, 0.9, 0.04, 0.5, "#aeb4b8");
        for (const dx of [-0.34, -0.14, 0.06, 0.26]) {
          B(dx, G + 0.38, -0.2, 0.1, 0.05, 0.3, "#9fc3d9");
          D(dx + 0.08, G + 0.38, -0.36, 0.02, 0.07, "#7f8a8f");
        }
        B(-0.3, G, 0.035, 0.2, 0.24, 0.012, "#51606b");
        // Rows of finished cars waiting for the transporter.
        const tones = ["#d6262b", "#e9e6de", "#3f8fc0", "#22272b", "#b9c0c4"];
        for (let r = 0; r < 2; r++)
          for (let i = 0; i < 5; i++) {
            B(-0.38 + i * 0.13, G + 0.01, 0.2 + r * 0.14, 0.09, 0.045, 0.1, tones[(n + i + r * 2) % tones.length]);
            B(-0.38 + i * 0.13, G + 0.055, 0.2 + r * 0.14, 0.07, 0.03, 0.06, "#3f5b6b");
          }
        B(0.36, G + 0.02, 0.28, 0.12, 0.1, 0.34, "#2f6fb5");
        B(0.36, G + 0.12, 0.28, 0.1, 0.012, 0.3, "#8f999d");
        return true;
      }
      case "riverport":
      case "deepport": {
        const deep = k === "deepport", tones = ["#c8372d", "#2f6fb5", "#2f9a4a", "#e2783b", "#e9e6de", "#3f5b6b"];
        lot(concrete);
        B(0, G, 0.44, 0.98, 0.03, 0.1, "#e2b93b");
        // Container stacks.
        for (let i = 0; i < (deep ? 4 : 2); i++)
          for (let lv = 0; lv < (deep ? 2 + ((n + i) % 3) : 1 + ((n + i) % 2)); lv++)
            B(-0.36 + i * 0.2, G + lv * 0.085, -0.28, 0.17, 0.085, 0.3, tones[(n + i * 3 + lv) % tones.length]);
        // Quay cranes: tall red-white gantries at the deep port, one yellow crane on the river.
        for (const dx of deep ? [-0.24, 0.2] : [0.1]) {
          const h = deep ? 0.95 : 0.5, c = deep ? "#c8372d" : "#e2b93b";
          for (const s of [-1, 1]) for (const dz of [0.1, 0.36]) B(dx + s * 0.08, G, dz, 0.025, h, 0.025, c);
          B(dx, G + h, 0.2, 0.2, 0.04, 0.6, c);
          B(dx, G + h * 0.6, 0.23, 0.19, 0.025, 0.29, deep ? white : c);
          B(dx, G + h + 0.04, 0.1, 0.08, 0.07, 0.1, white);
          B(dx, G + h - 0.25, 0.4, 0.006, 0.25, 0.006, "#22272b");
          B(dx, G + h - 0.31, 0.4, 0.1, 0.06, 0.06, tones[(n + Math.round(dx * 10) + 9) % tones.length]);
        }
        if (!deep) {
          B(-0.28, G, 0.1, 0.34, 0.24, 0.3, "#d9dde0");
          for (const [i, w] of [0.38, 0.24, 0.1].entries()) B(-0.28, G + 0.24 + i * 0.035, 0.1, w, 0.035, 0.32, "#5a7fa0");
          B(0.36, G + 0.02, -0.04, 0.12, 0.08, 0.2, "#e2b93b");
        } else B(0.42, G, -0.3, 0.1, 0.5, 0.1, "#dfe6ea");
        return true;
      }
      case "railyard": {
        lot("#8a8478");
        const tones = ["#8f3a2a", "#3f5b6b", "#2f9a4a", "#c9a36b", "#2f6fb5"];
        // Three tracks with freight wagons, a locomotive and a signal gantry.
        for (const [r, dz] of [-0.3, 0, 0.3].entries()) {
          for (const s of [-1, 1]) B(0, G, dz + s * 0.045, 0.98, 0.012, 0.012, "#51606b");
          for (let i = -6; i <= 6; i++) B(i * 0.075, G, dz, 0.025, 0.006, 0.13, "#6b4a2f");
          for (let i = 0; i < 3; i++) {
            if ((n + r + i) % 4 === 0) continue;
            const dx = -0.3 + i * 0.3 + (r % 2) * 0.05;
            if (r === 1 && i === 0) {
              B(dx, G + 0.02, dz, 0.26, 0.11, 0.1, "#e2b93b");
              B(dx - 0.07, G + 0.13, dz, 0.1, 0.05, 0.1, "#22272b");
            } else B(dx, G + 0.02, dz, 0.26, 0.11, 0.1, tones[(n + r * 2 + i) % tones.length]);
            B(dx, G + 0.02, dz, 0.27, 0.02, 0.09, "#22272b");
          }
        }
        for (const s of [-1, 1]) B(0.42, G, s * 0.42, 0.02, 0.4, 0.02, "#51606b");
        B(0.42, G + 0.4, 0, 0.03, 0.03, 0.86, "#51606b");
        for (const dz of [-0.3, 0, 0.3]) B(0.42, G + 0.34, dz, 0.035, 0.06, 0.035, dz ? "#2fbf4a" : "#e53b2f");
        return true;
      }
      case "justicehub": {
        lot(paving);
        // Small civic office: porch on two columns, scales of justice on a post, bench under a tree.
        B(0, G, -0.16, 0.7, 0.34, 0.44, "#efe9dc");
        for (const [i, w] of [0.78, 0.6, 0.4, 0.2].entries()) B(0, G + 0.34 + i * 0.04, -0.16, w, 0.04, 0.5, "#5b6b8c");
        B(0, G + 0.3, 0.14, 0.4, 0.04, 0.2, "#5b6b8c");
        for (const dx of [-0.16, 0.16]) B(dx, G, 0.2, 0.035, 0.3, 0.035, white);
        B(0, G, 0.065, 0.14, 0.24, 0.012, "#6b4a2f");
        for (const dx of [-0.24, 0.24]) win(dx, G + 0.12, 0.065, 0.12, 0.12);
        B(0.36, G, 0.3, 0.016, 0.3, 0.016, "#d8b65a");
        B(0.36, G + 0.3, 0.3, 0.16, 0.012, 0.012, "#d8b65a");
        for (const s of [-1, 1]) D(0.36 + s * 0.07, G + 0.24, 0.3, 0.03, 0.01, "#d8b65a");
        B(-0.34, G, 0.36, 0.16, 0.03, 0.05, "#a9784a");
        tree(-0.38, 0.2, 1.1);
        flag(0.42, -0.36);
        return true;
      }
      case "youth": {
        lot(grass);
        // Futsal court with goals, a half basketball court, a skate ramp and a clubhouse.
        B(-0.14, G, 0.12, 0.62, 0.012, 0.44, "#3f8f6a");
        B(-0.14, G + 0.012, 0.12, 0.012, 0.004, 0.44, white);
        B(-0.14, G + 0.012, 0.12, 0.1, 0.004, 0.1, "#57a784");
        for (const s of [-1, 1]) {
          B(-0.14 + s * 0.3, G, 0.12, 0.012, 0.08, 0.14, white);
          B(-0.14 + s * 0.3, G + 0.08, 0.12, 0.012, 0.012, 0.14, white);
        }
        B(0.34, G, 0.14, 0.24, 0.012, 0.4, "#d9783f");
        B(0.34, G, 0.33, 0.012, 0.22, 0.012, "#51606b");
        B(0.34, G + 0.18, 0.32, 0.1, 0.07, 0.012, white);
        B(-0.2, G, -0.32, 0.44, 0.22, 0.22, "#f6dfa0");
        B(-0.2, G + 0.22, -0.32, 0.48, 0.04, 0.26, "#e2783b");
        for (const dx of [-0.32, -0.1]) win(dx, G + 0.08, -0.205, 0.12, 0.09);
        for (const [i, h] of [0.03, 0.07, 0.12].entries()) B(0.2 + i * 0.07, G, -0.32, 0.07, h, 0.2, "#aeb4b8");
        B(0.42, G, -0.32, 0.03, 0.14, 0.2, "#aeb4b8");
        return true;
      }
      case "probation": {
        lot(paving);
        // Plain two-storey government office with a covered check-in counter and bike parking.
        B(0, G, -0.18, 0.78, 0.48, 0.42, "#dfe2dc");
        B(0, G + 0.48, -0.18, 0.82, 0.04, 0.46, "#5b6b8c");
        B(0, G + 0.24, 0.035, 0.78, 0.03, 0.012, "#5b6b8c");
        for (const y of [0.08, 0.3]) for (const dx of [-0.28, -0.1, 0.1, 0.28]) if (y > 0.1 || dx !== -0.1) win(dx, G + y, 0.035, 0.11, 0.1);
        B(-0.1, G, 0.035, 0.12, 0.2, 0.012, "#51606b");
        B(0.22, G + 0.26, 0.2, 0.34, 0.03, 0.26, "#8fa6b3");
        for (const dx of [0.07, 0.37]) B(dx, G, 0.31, 0.02, 0.26, 0.02, "#7f8a8f");
        B(0.22, G, 0.14, 0.26, 0.1, 0.06, "#c9c6ba");
        for (const [i, dx] of [-0.4, -0.3, -0.2].entries()) {
          B(dx, G, 0.36, 0.03, 0.06, 0.14, ["#d6262b", "#2f6fb5", "#22272b"][i]);
          B(dx, G + 0.06, 0.32, 0.04, 0.03, 0.04, "#22272b");
        }
        flag(0.42, 0.4);
        return true;
      }
      case "workshop": {
        lot(concrete);
        // Community workshop: an open-sided timber hall with a terracotta roof, a drying rack
        // of cloth, stacked baskets and a small sales stall at the front.
        for (const [dx, dz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.04], [0.36, 0.04]]) B(dx, G, dz, 0.05, 0.3, 0.05, "#7a5636");
        B(0, G, -0.36, 0.72, 0.3, 0.03, "#e9dcc2");
        for (const [i, w2] of [0.9, 0.66, 0.4].entries()) B(0, G + 0.3 + i * 0.045, -0.16, w2, 0.045, 0.56 - i * 0.12, "#c4623c");
        B(-0.18, G, -0.16, 0.2, 0.09, 0.14, "#a9784a");
        B(0.16, G, -0.2, 0.22, 0.1, 0.1, "#8b6b4a");
        for (const [i, c2] of ["#d8483b", "#3f8fc0", "#e2b93b", "#5a9e5c"].entries()) B(-0.3 + i * 0.09, G + 0.08, 0.2, 0.07, 0.14, 0.012, c2);
        B(-0.16, G + 0.22, 0.2, 0.4, 0.012, 0.012, "#7a5636");
        for (let i = 0; i < 3; i++) D(0.26, G + i * 0.05, 0.16, 0.06 - i * 0.008, 0.05, "#c9a36b");
        B(0.2, G, 0.36, 0.3, 0.09, 0.1, "#b8553a");
        B(0.2, G + 0.16, 0.36, 0.34, 0.02, 0.14, "#f0c75e");
        tree(-0.38, 0.36);
        return true;
      }
      case "jobcenter": {
        lot(concrete);
        // Training workshop: open bays showing a car on a lift and workbenches, a practice yard.
        B(0, G, -0.22, 0.86, 0.36, 0.36, "#e6dccc");
        for (const [i, w] of [0.92, 0.7, 0.44].entries()) B(0, G + 0.36 + i * 0.04, -0.22, w, 0.04, 0.42, "#e2783b");
        for (const dx of [-0.28, 0, 0.28]) B(dx, G, -0.035, 0.24, 0.28, 0.012, "#2a3238");
        B(-0.28, G + 0.08, -0.02, 0.16, 0.05, 0.08, "#3f8fc0");
        B(-0.28, G, -0.02, 0.02, 0.08, 0.02, "#e2b93b");
        B(0, G, -0.02, 0.18, 0.07, 0.06, "#a9784a");
        B(0.28, G, -0.02, 0.1, 0.1, 0.06, "#7f8a8f");
        B(-0.3, G, 0.3, 0.22, 0.1, 0.05, "#b8553a");
        B(-0.24, G + 0.1, 0.3, 0.1, 0.05, 0.05, "#b8553a");
        for (let i = 0; i < 3; i++) B(0.06, G + i * 0.03, 0.32, 0.24, 0.03, 0.06 - i * 0.012, "#c9a36b");
        for (const dx of [0.3, 0.4]) B(dx, G, 0.36, 0.04, 0.08, 0.04, "#ff7a1a");
        return true;
      }
      case "temple": {
        lot("#d8cfb8");
        fence(white, 0.08);
        // Ordination hall with a three-tier roof and gold finials, beside a white chedi.
        B(-0.12, G, -0.06, 0.52, 0.06, 0.66, white);
        B(-0.12, G + 0.06, -0.06, 0.4, 0.3, 0.54, "#f3ead6");
        for (const dz of [-0.26, -0.06, 0.14]) for (const s of [-1, 1]) B(-0.12 + s * 0.215, G + 0.06, dz, 0.03, 0.3, 0.04, "#c8372d");
        for (const [t, len] of [0.7, 0.54, 0.38].entries())
          for (const [i, w] of [0.52, 0.36, 0.2, 0.06].entries()) {
            B(-0.12, G + 0.36 + t * 0.09 + i * 0.04, -0.06, w - t * 0.06, 0.04, len, i % 2 ? "#d9642e" : "#c8502a");
            if (i === 3) for (const s of [-1, 1]) B(-0.12, G + 0.4 + t * 0.09 + i * 0.04, -0.06 + s * len * 0.5, 0.02, 0.08, 0.02, "#f0c64a");
          }
        B(-0.12, G + 0.06, 0.215, 0.12, 0.2, 0.012, "#8a251b");
        B(-0.12, G + 0.3, 0.22, 0.3, 0.05, 0.012, "#f0c64a");
        for (const [i, r] of [0.15, 0.12, 0.09].entries()) D(0.3, G + i * 0.05, -0.22, r, 0.05, white);
        S(0.3, G + 0.21, -0.22, 0.085, white, 1.1);
        D(0.3, G + 0.28, -0.22, 0.03, 0.1, "#f0c64a");
        B(0.3, G + 0.38, -0.22, 0.014, 0.2, 0.014, "#f0c64a");
        tree(0.32, 0.28, 1.3);
        return true;
      }
      case "floating": {
        lot("#8a7a5a");
        // A canal between wooden walkways, vendor boats loaded with produce, stilt stalls.
        B(0, G, 0.06, 0.98, 0.03, 0.4, "#4f9aa8");
        for (const dz of [-0.2, 0.32]) {
          B(0, G + 0.02, dz, 0.98, 0.03, 0.1, "#a9784a");
          for (let i = -4; i <= 4; i++) B(i * 0.11, G, dz, 0.016, 0.03, 0.1, "#6b4a2f");
        }
        const goods = ["#e2783b", "#5fa84c", "#d6262b", "#f0c64a", "#b45ad6"];
        for (const [i, [dx, dz]] of ([[-0.3, 0], [0.02, 0.12], [0.3, -0.02], [-0.1, 0.18]] as [number, number][]).entries()) {
          B(dx, G + 0.03, dz, 0.24, 0.035, 0.07, "#8a563b");
          for (const s of [-1, 1]) B(dx + s * 0.13, G + 0.04, dz, 0.04, 0.03, 0.04, "#8a563b");
          for (let j = 0; j < 3; j++) B(dx - 0.06 + j * 0.05, G + 0.065, dz, 0.04, 0.03, 0.05, goods[(n + i + j) % goods.length]);
          S(dx + 0.09, G + 0.12, dz, 0.035, "#e9d9a6", 0.35);
        }
        for (const [i, dx] of [-0.32, 0, 0.32].entries()) {
          B(dx, G + 0.05, -0.36, 0.26, 0.16, 0.2, "#c9a36b");
          for (const [j, w] of [0.32, 0.2, 0.08].entries()) B(dx, G + 0.21 + j * 0.04, -0.36, w, 0.04, 0.26, "#8a563b");
          B(dx, G + 0.14, -0.24, 0.26, 0.012, 0.08, goods[(n + i) % goods.length]);
        }
        return true;
      }
      case "streetfood": {
        lot("#5a5d60");
        const tones = ["#d6262b", "#f0c64a", "#2f9a4a", "#2f6fb5", "#e2783b"];
        // Carts under umbrellas, plastic stools and tables, a string of lights overhead.
        for (let i = 0; i < 4; i++) {
          const dx = -0.36 + i * 0.24, dz = i % 2 ? -0.3 : -0.22;
          B(dx, G + 0.03, dz, 0.16, 0.1, 0.1, "#b9c0c4");
          B(dx, G + 0.13, dz, 0.16, 0.04, 0.1, "#3f5b6b");
          for (const s of [-1, 1]) D(dx + s * 0.06, G, dz + 0.05, 0.022, 0.02, "#22272b");
          B(dx, G + 0.13, dz, 0.012, 0.18, 0.012, "#d9d9d6");
          S(dx, G + 0.31, dz, 0.13, tones[(n + i) % tones.length], 0.3);
          light(x + dx, G + 0.17, z + dz + 0.052, 0.12, 0.03);
        }
        for (const [i, [dx, dz]] of ([[-0.3, 0.14], [0, 0.2], [0.3, 0.12], [-0.14, 0.38], [0.2, 0.38]] as [number, number][]).entries()) {
          B(dx, G + 0.06, dz, 0.1, 0.012, 0.1, "#dfe6ea");
          B(dx, G, dz, 0.016, 0.06, 0.016, "#7f8a8f");
          for (const [j, [sx, sz]] of [[-1, 0], [1, 0], [0, 1]].entries()) B(dx + sx * 0.085, G, dz + sz * 0.085, 0.035, 0.035, 0.035, tones[(n + i + j) % tones.length]);
        }
        for (const s of [-1, 1]) B(s * 0.46, G, -0.02, 0.016, 0.5, 0.016, "#51606b");
        B(0, G + 0.5, -0.02, 0.92, 0.006, 0.006, "#22272b");
        for (let i = -5; i <= 5; i++) {
          B(i * 0.08, G + 0.475, -0.02, 0.025, 0.025, 0.025, i % 2 ? "#ffd98a" : "#ff9a5a");
          light(x + i * 0.08, G + 0.487, z - 0.005, 0.03, 0.03);
        }
        return true;
      }
      case "backpack": {
        lot("#77706a");
        const walls = ["#e86f5a", "#4fb0a8", "#f0c64a", "#8a6fd0"];
        // Narrow guesthouses painted loud colours, balconies, bar signs, a tuk-tuk out front.
        for (let i = 0; i < 4; i++) {
          const dx = -0.36 + i * 0.24, floors = 2 + ((n + i) % 2), hgt = floors * 0.2;
          B(dx, G, -0.2, 0.22, hgt, 0.42, walls[(n + i) % walls.length]);
          B(dx, G + hgt, -0.2, 0.24, 0.03, 0.44, "#5a4a42");
          for (let f = 1; f < floors; f++) {
            B(dx, G + f * 0.2, 0.04, 0.22, 0.04, 0.07, "#f3f1ea");
            win(dx, G + f * 0.2 + 0.06, 0.015, 0.13, 0.09);
          }
          B(dx, G, 0.015, 0.16, 0.14, 0.012, "#2a3238");
          B(dx, G + 0.15, 0.06, 0.2, 0.05, 0.02, ["#22272b", "#8f1d4a", "#1d4a8f"][(n + i) % 3]);
          light(x + dx, G + 0.175, z + 0.072, 0.17, 0.03);
          if ((n + i) % 2) S(dx, G + hgt + 0.05, -0.2, 0.05, "#4f9a45");
        }
        B(-0.1, G + 0.02, 0.34, 0.16, 0.06, 0.09, "#2f6fb5");
        B(-0.08, G + 0.13, 0.34, 0.14, 0.02, 0.1, "#f0c64a");
        for (const dx of [-0.16, -0.02]) B(dx, G + 0.08, 0.34, 0.012, 0.05, 0.09, "#51606b");
        for (const [dx, dz] of [[0.22, 0.34], [0.36, 0.3]]) {
          B(dx, G + 0.05, dz, 0.09, 0.012, 0.09, "#dfe6ea");
          B(dx, G, dz, 0.016, 0.05, 0.016, "#7f8a8f");
        }
        return true;
      }
      case "boxing": {
        lot(paving);
        // Round arena with a stepped roof; the ring shows on the open lantern on top.
        D(0, G, -0.04, 0.4, 0.3, "#e6dccc");
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          B(Math.cos(a) * 0.4, G, -0.04 + Math.sin(a) * 0.4, 0.04, 0.3, 0.04, "#c8372d");
        }
        D(0, G + 0.3, -0.04, 0.43, 0.04, "#c8372d");
        D(0, G + 0.34, -0.04, 0.34, 0.05, "#b8442f");
        D(0, G + 0.39, -0.04, 0.24, 0.05, "#c8372d");
        B(0, G + 0.44, -0.04, 0.24, 0.02, 0.24, "#2f6fb5");
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(sx * 0.11, G + 0.46, -0.04 + sz * 0.11, 0.016, 0.08, 0.016, sx * sz > 0 ? "#d6262b" : "#1c2f6b");
        for (const y of [0.49, 0.52]) {
          for (const s of [-1, 1]) B(0, G + y, -0.04 + s * 0.11, 0.22, 0.006, 0.006, white);
          for (const s of [-1, 1]) B(s * 0.11, G + y, -0.04, 0.006, 0.006, 0.22, white);
        }
        B(0, G, 0.38, 0.26, 0.2, 0.06, "#8a251b");
        B(0, G, 0.412, 0.14, 0.15, 0.006, "#22272b");
        for (const s of [-1, 1]) {
          S(s * 0.07, G + 0.29, 0.4, 0.05, "#d6262b", 1.2);
          B(s * 0.07, G + 0.2, 0.4, 0.05, 0.04, 0.04, white);
        }
        return true;
      }
      case "themepark": {
        lot("#bfe0a8");
        const tones = ["#d6262b", "#f0c64a", "#2f6fb5", "#2f9a4a", "#e86fb8", "#e2783b"];
        // Ferris wheel on an A-frame, a striped tent, and a water slide into a pool.
        for (const s of [-1, 1]) B(-0.2 + s * 0.08, G, -0.3, 0.025, 0.56, 0.025, white);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          B(-0.2 + Math.cos(a) * 0.3, G + 0.49 + Math.sin(a) * 0.3, -0.3, 0.06, 0.06, 0.05, tones[i % tones.length]);
          B(-0.2 + Math.cos(a) * 0.15, G + 0.515 + Math.sin(a) * 0.15, -0.3, 0.02, 0.02, 0.012, "#b9c0c4");
        }
        B(-0.2, G + 0.515, -0.3, 0.6, 0.012, 0.012, "#b9c0c4");
        B(-0.2, G + 0.22, -0.3, 0.012, 0.6, 0.012, "#b9c0c4");
        for (const [i, r] of [0.17, 0.13, 0.08].entries()) D(0.28, G + i * 0.07, -0.26, r, 0.07, i % 2 ? white : "#d6262b");
        S(0.28, G + 0.21, -0.26, 0.06, "#f0c64a", 1.4);
        B(0.1, G, 0.3, 0.5, 0.03, 0.3, "#4fc3df");
        B(0.36, G, 0.3, 0.05, 0.4, 0.05, "#aeb4b8");
        for (let i = 0; i < 5; i++) B(0.3 - i * 0.07, G + 0.34 - i * 0.07, 0.3, 0.08, 0.03, 0.08, i % 2 ? "#2f6fb5" : "#4fc3df");
        for (const [i, dx] of [-0.4, -0.3].entries()) {
          S(dx, G + 0.14, 0.34, 0.06, tones[(n + i) % tones.length], 0.4);
          B(dx, G, 0.34, 0.01, 0.14, 0.01, white);
        }
        return true;
      }
      case "beachshop": {
        lot("#ecd9a0");
        // Thatched surf shack with a counter, boards stood in the sand and parasols.
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(-0.12 + sx * 0.24, G, -0.2 + sz * 0.18, 0.025, 0.26, 0.025, "#8a563b");
        B(-0.12, G, -0.3, 0.46, 0.22, 0.14, "#c9a36b");
        B(-0.12, G + 0.1, -0.04, 0.46, 0.03, 0.08, "#a9784a");
        for (const [i, w] of [0.62, 0.46, 0.3, 0.14].entries()) B(-0.12, G + 0.26 + i * 0.045, -0.2, w, 0.045, 0.5 - i * 0.06, i % 2 ? "#c9a85a" : "#b8964a");
        for (const [i, c] of ["#e2783b", "#4fb0a8", "#f0c64a", "#e86fb8"].entries()) {
          B(0.24 + i * 0.06, G, -0.34, 0.04, 0.3 - (i % 2) * 0.04, 0.016, c);
          B(0.24 + i * 0.06, G + 0.12, -0.33, 0.012, 0.12, 0.004, white);
        }
        for (const [dx, dz, c] of [[0.2, 0.2, "#d6262b"], [-0.24, 0.32, "#2f6fb5"]] as [number, number, string][]) {
          B(dx, G, dz, 0.012, 0.22, 0.012, white);
          S(dx, G + 0.22, dz, 0.13, c, 0.3);
          B(dx + 0.08, G + 0.02, dz + 0.06, 0.07, 0.02, 0.16, white);
        }
        palm(0.4, 0.4, 1);
        return true;
      }
      case "bungalow": {
        lot("#ecd9a0");
        // Two stilt huts with steep thatch roofs and a hammock between palms.
        for (const [dx, dz] of [[-0.24, -0.2], [0.2, 0.06]]) {
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(dx + sx * 0.11, G, dz + sz * 0.1, 0.02, 0.1, 0.02, "#6b4a2f");
          B(dx, G + 0.1, dz, 0.3, 0.02, 0.32, "#a9784a");
          B(dx, G + 0.12, dz - 0.03, 0.26, 0.16, 0.22, "#c9a36b");
          B(dx, G + 0.12, dz + 0.082, 0.07, 0.12, 0.006, "#6b4a2f");
          for (const [i, w] of [0.36, 0.26, 0.16, 0.06].entries()) B(dx, G + 0.28 + i * 0.05, dz - 0.03, w, 0.05, 0.3, i % 2 ? "#b8964a" : "#a8863f");
        }
        palm(-0.38, 0.34, 1.1);
        palm(0.04, 0.4, 0.9);
        B(-0.17, G + 0.12, 0.37, 0.4, 0.012, 0.05, "#e86f5a");
        return true;
      }
      case "resort": {
        lot("#e6dcc0");
        // Terraced hotel block stepping back above a pool with sunbeds and palms.
        for (let f = 0; f < 4; f++) {
          B(0, G + f * 0.2, -0.3 - f * 0.02, 0.9, 0.2, 0.3 - f * 0.04, white);
          B(0, G + f * 0.2 + 0.18, -0.14 - f * 0.04, 0.9, 0.03, 0.05, "#d9d2bf");
          if (f) for (let i = -3; i <= 3; i++) win(i * 0.125, G + f * 0.2 + 0.05, -0.145 - f * 0.04, 0.08, 0.1);
        }
        B(0, G + 0.8, -0.36, 0.94, 0.04, 0.2, "#b8442f");
        B(0, G, -0.145, 0.2, 0.16, 0.012, "#3f5b6b");
        B(0.04, G, 0.2, 0.62, 0.012, 0.36, "#e9e0c4");
        B(0.04, G + 0.012, 0.2, 0.54, 0.012, 0.28, "#4fc3df");
        for (const [i, dx] of [-0.16, 0, 0.16, 0.32].entries()) {
          B(dx, G + 0.02, 0.44, 0.06, 0.02, 0.07, white);
          if (i % 2) {
            B(dx + 0.05, G, 0.44, 0.008, 0.14, 0.008, white);
            S(dx + 0.05, G + 0.14, 0.44, 0.07, "#e2783b", 0.3);
          }
        }
        palm(-0.4, 0.2, 1.1);
        palm(-0.38, 0.42, 0.9);
        palm(0.42, 0.1, 1);
        return true;
      }
      case "poolvilla": {
        lot("#cfe0b0");
        // Flat-roofed white villa with glass walls, a timber deck and an infinity pool.
        B(-0.1, G, -0.22, 0.6, 0.22, 0.36, white);
        B(-0.1, G + 0.22, -0.2, 0.7, 0.03, 0.46, "#e9e6de");
        B(-0.1, G + 0.03, -0.035, 0.5, 0.17, 0.012, "#5fa3c9");
        light(x - 0.1, G + 0.115, z - 0.025, 0.46, 0.14);
        B(0.1, G + 0.25, -0.26, 0.3, 0.2, 0.28, white);
        B(0.1, G + 0.45, -0.26, 0.36, 0.03, 0.34, "#e9e6de");
        B(0.1, G + 0.28, -0.115, 0.26, 0.14, 0.012, "#5fa3c9");
        B(-0.02, G, 0.1, 0.8, 0.025, 0.2, "#a9784a");
        B(-0.02, G, 0.32, 0.8, 0.03, 0.24, "#3fc3df");
        B(-0.02, G + 0.03, 0.44, 0.8, 0.01, 0.012, "#dff3f5");
        for (const dx of [-0.3, -0.18]) B(dx, G + 0.025, 0.1, 0.07, 0.02, 0.14, white);
        palm(0.4, 0.06, 1.1);
        S(0.4, G + 0.06, -0.36, 0.08, "#4f9a45");
        return true;
      }
      case "street": {
        // u runs along the road and v across it, so one description serves both directions.
        const kind = o.kind ?? "road",
          along = !!o.along,
          across = o.across ?? (() => false),
          mods = o.mods ?? [],
          R = (u: number, y: number, v: number, lu: number, h: number, lv: number, c: string) =>
            along ? B(u, y, v, lu, h, lv, c) : B(v, y, u, lv, h, lu, c),
          RD = (u: number, y: number, v: number, r: number, h: number, c: string) => (along ? D(u, y, v, r, h, c) : D(v, y, u, r, h, c)),
          RS = (u: number, y: number, v: number, r: number, c: string, q = 1) => (along ? S(u, y, v, r, c, q) : S(v, y, u, r, c, q)),
          dashes = (v: number, y: number, c: string, len = 0.16, wide = 0.022) => {
            for (let i = 0; i < 3; i++) R(-0.33 + i * 0.33, y, v, len, 0.004, wide, c);
          },
          Y = 0.096,
          junction = across(-1) || across(1),
          yellow = "#f2c94c",
          line = "#f3f1ea",
          post = "#51606b",
          walk = mods.includes("walk");
        if (kind === "expressway") {
          // Deck on round piers with a cross-head, crash barriers, a centre divider and lamps;
          // the shade underneath is used for parking.
          RD(0, 0.02, 0, 0.1, 0.5, "#9aa1a6");
          R(0, 0.5, 0, 0.22, 0.06, 0.74, "#8c949b");
          for (const d of [-1, 1]) if (!across(d)) R(0, 0.68, d * 0.47, 1, 0.09, 0.05, "#e9e6de");
          R(0, 0.68, 0, 1, 0.05, 0.03, "#c9c6ba");
          if (rich) for (const d of [-1, 1]) dashes(d * 0.23, 0.681, line);
          if (n % 2) {
            R(0.3, 0.73, 0, 0.02, 0.5, 0.02, post);
            R(0.3, 1.21, 0, 0.02, 0.02, 0.4, post);
            for (const d of [-1, 1]) R(0.3, 1.19, d * 0.19, 0.06, 0.02, 0.05, "#ffe9a8");
          }
          R(0, 0.02, 0, 1, 0.03, 0.9, "#8f9396");
          if (rich && n % 3 === 0)
            for (const d of [-1, 1]) {
              R(0.28, 0.06, d * 0.27, 0.22, 0.07, 0.11, ["#e9e6de", "#3f8fc0", "#d6262b", "#22272b"][(n + d + 4) % 4]);
              R(0.26, 0.13, d * 0.27, 0.11, 0.04, 0.1, glass);
            }
          return false;
        }
        // Kerb: red-white on roads, plain concrete in a lane; it sits inside the pavement if any.
        const edge = walk ? 0.3 : 0.476;
        for (const d of [-1, 1]) {
          if (across(d)) continue;
          if (kind === "soi" && !walk) {
            R(0, 0.09, d * 0.41, 1, 0.014, 0.18, "#8f8a7d");
            continue;
          }
          if (rich && kind !== "soi") for (let i = 0; i < 4; i++) R(-0.375 + i * 0.25, 0.09, d * edge, 0.25, 0.05, 0.045, i % 2 ? "#f6f1df" : "#d23a2c");
          else R(0, 0.09, d * edge, 1, 0.05, 0.045, kind === "soi" ? "#a9a59a" : "#e3ddca");
          if (!walk) continue;
          // Tiled pavement with a tactile strip, a tree in a grate and a bench.
          R(0, 0.09, d * 0.41, 1, 0.04, 0.18, "#d8cfbc");
          R(0, 0.13, d * 0.36, 1, 0.003, 0.028, "#e9c53f");
          if (rich) for (let i = 0; i < 4; i++) R(-0.375 + i * 0.25, 0.13, d * 0.43, 0.006, 0.002, 0.12, "#b9b09c");
          if ((n + d + 4) % 2 === 0) {
            R(0.22, 0.13, d * 0.43, 0.1, 0.003, 0.1, "#5a5d60");
            R(0.22, 0.13, d * 0.43, 0.025, 0.2, 0.025, "#6b4a2f");
            RS(0.22, 0.42, d * 0.43, 0.12, ["#4f9a45", "#3f8a4a", "#5fa84c"][n % 3], 0.9);
          } else if (rich && n % 3 === 0) {
            R(-0.2, 0.13, d * 0.45, 0.18, 0.035, 0.05, "#8a5f3c");
            R(-0.2, 0.165, d * 0.475, 0.18, 0.05, 0.012, "#8a5f3c");
          }
        }
        if (!junction) {
          if (kind === "soi") {
            // Narrow lane: no centre line, patched asphalt, a drain cover, potted plants.
            R(-0.3 + (n % 3) * 0.2, Y, 0.08, 0.24, 0.003, 0.2, "#3b4249");
            if (n % 2) R(0.18, Y, -0.14, 0.16, 0.003, 0.14, "#555d64");
            R(0.3, Y, -0.24, 0.1, 0.004, 0.06, "#7d858a");
            if (rich && !walk && n % 3 === 0) {
              R(-0.3, 0.104, 0.42, 0.05, 0.05, 0.05, "#b8553a");
              RS(-0.3, 0.19, 0.42, 0.045, "#4f9a45");
              R(0.1, 0.104, -0.43, 0.05, 0.04, 0.05, "#8a4a32");
              RS(0.1, 0.18, -0.43, 0.04, "#5fa84c");
            }
          } else if (kind === "road") dashes(0, Y, yellow, 0.18, 0.028);
          else if (kind === "boulevard") {
            // Planted median with alternating trees and double-arm lamps, three lanes each way.
            R(0, 0.09, 0, 1, 0.05, 0.11, "#c9c4b6");
            R(0, 0.14, 0, 1, 0.012, 0.075, "#5fa84c");
            if (n % 2) {
              R(0, 0.14, 0, 0.022, 0.8, 0.022, post);
              R(0, 0.92, 0, 0.022, 0.022, 0.4, post);
              for (const d of [-1, 1]) R(0, 0.9, d * 0.19, 0.06, 0.02, 0.05, "#ffe9a8");
            } else {
              R(0, 0.15, 0, 0.025, 0.2, 0.025, "#6b4a2f");
              RS(0, 0.44, 0, 0.13, ["#4f9a45", "#3f8a4a", "#5fa84c"][n % 3], 0.9);
              if (rich) for (const u of [-0.3, 0.3]) RS(u, 0.17, 0, 0.045, "#3f8a4a", 0.8);
            }
            for (const d of [-1, 1]) for (const v of [0.18, 0.31]) dashes(d * v, Y, line);
          } else {
            // Four lanes: double yellow centre line and one dashed divider each way.
            for (const d of [-1, 1]) {
              R(0, Y, d * 0.025, 1, 0.004, 0.018, yellow);
              dashes(d * 0.22, Y, line);
            }
          }
        }
        if (mods.includes("lamp")) {
          // Tall pole with a curved arm over the carriageway and a small flag.
          R(-0.35, 0.09, -0.45, 0.06, 0.07, 0.06, "#3f4a52");
          R(-0.35, 0.16, -0.45, 0.028, 1.0, 0.028, post);
          R(-0.35, 1.14, -0.4, 0.024, 0.024, 0.1, post);
          R(-0.35, 1.17, -0.3, 0.024, 0.024, 0.14, post);
          R(-0.35, 1.15, -0.2, 0.07, 0.025, 0.1, "#ffe9a8");
          if (rich) for (const [i, c] of ["#c8102e", "#ffffff", "#1c2f6b", "#1c2f6b", "#ffffff", "#c8102e"].entries()) R(-0.29, 0.78 + i * 0.018, -0.45, 0.1, 0.018, 0.006, c);
        }
        if (o.signal) {
          // Signal on a mast arm with a three-lamp head, a stop line and a zebra crossing.
          R(0.4, 0.09, 0.44, 0.04, 0.95, 0.04, "#2f3a42");
          R(0.4, 0.98, 0.22, 0.03, 0.03, 0.46, "#2f3a42");
          for (const v of [0.02, 0.44]) {
            R(0.4, v ? 0.6 : 0.76, v, 0.07, 0.24, 0.07, "#1f2529");
            for (const [i, c] of ["#3ad15a", "#f2c94c", "#ff3924"].entries()) R(0.362, (v ? 0.62 : 0.78) + i * 0.07, v, 0.012, 0.05, 0.05, c);
          }
          R(0.22, Y, 0, 0.03, 0.004, 0.84, line);
          for (let i = 0; i < 6; i++) R(0.33, Y, -0.35 + i * 0.14, 0.12, 0.004, 0.07, line);
        }
        return false;
      }
      case "house": {
        // Tier 1 home, three different houses on a dressed lot.
        const v = o.v ?? 0,
          wall = ["#f1e6cf", "#e6ddd0", "#dfe8dc", "#f0dcd0"][n % 4],
          paint = ["#d6262b", "#e9e6de", "#3f8fc0", "#22272b", "#b9c0c4"][n % 5],
          // A car parked nose-out on the drive.
          carZ = (dx: number, dz: number, body: string) => {
            B(dx, G + 0.02, dz, 0.12, 0.075, 0.26, body);
            B(dx, G + 0.095, dz - 0.02, 0.11, 0.045, 0.13, glass);
            for (const s of [-1, 1]) B(dx, G, dz + s * 0.085, 0.13, 0.035, 0.05, "#22272b");
          };
        if (v === 0) {
          // Wooden house on stilts: veranda, steep tiled gable, steps, water jar, scooter below.
          lot("#86b05c");
          B(0.2, G, 0.4, 0.14, 0.006, 0.16, "#b89a6a");
          for (const dx of [-0.26, 0, 0.26]) for (const dz of [-0.32, -0.08, 0.15]) B(dx, G, dz, 0.03, 0.16, 0.03, "#5a3d28");
          B(0, G + 0.16, -0.09, 0.62, 0.03, 0.54, "#8a5f3c");
          B(0, G + 0.19, -0.16, 0.56, 0.24, 0.36, n % 2 ? "#a9784a" : "#9a6a42");
          if (rich) for (const y of [0.25, 0.31, 0.37]) B(0, G + y, 0.022, 0.56, 0.008, 0.006, "#7a5234");
          B(0.12, G + 0.19, 0.026, 0.09, 0.18, 0.008, "#4a3322");
          win(-0.14, G + 0.26, 0.026, 0.12, 0.1);
          for (const dx of [-0.29, 0.29]) B(dx, G + 0.19, 0.16, 0.025, 0.24, 0.025, "#5a3d28");
          B(-0.1, G + 0.19, 0.17, 0.4, 0.07, 0.012, "#6b4a2f");
          for (const [i, deep] of [0.78, 0.58, 0.38, 0.16].entries()) B(0, G + 0.43 + i * 0.05, -0.09, 0.7, 0.05, deep, i % 2 ? "#a04f33" : "#b55a3a");
          for (let i = 0; i < 3; i++) B(0.2, G + (2 - i) * 0.05, 0.21 + i * 0.05, 0.12, 0.03, 0.05, "#8a5f3c");
          D(-0.38, G, 0.26, 0.045, 0.09, "#8a4a32");
          B(-0.08, G, -0.08, 0.05, 0.07, 0.16, paint);
          B(-0.08, G + 0.07, -0.03, 0.07, 0.03, 0.03, "#22272b");
          palm(0.4, -0.36, 0.8);
          tree(-0.4, -0.32, 1);
          if (rich) {
            for (const dx of [-0.42, -0.14]) B(dx, G, 0.42, 0.012, 0.2, 0.012, "#7f8a8f");
            for (const [i, c] of ["#e86f5a", "#f3f1ea", "#4fb0a8"].entries()) B(-0.36 + i * 0.08, G + 0.11, 0.42, 0.06, 0.08, 0.006, c);
          }
          return true;
        }
        if (v === 1) {
          // Concrete bungalow: hip roof, carport with a car, garden wall and gate, water tank.
          lot("#bdb7a6");
          B(-0.26, G, 0.3, 0.4, 0.008, 0.28, grass);
          fence("#e6e0d0", 0.09);
          B(-0.28, G, 0.47, 0.4, 0.09, 0.02, "#e6e0d0");
          B(0.2, G, 0.47, 0.34, 0.07, 0.012, "#51606b");
          B(-0.1, G, -0.12, 0.6, 0.26, 0.5, wall);
          for (const [i, [w, deep]] of ([[0.72, 0.62], [0.56, 0.46], [0.38, 0.28], [0.18, 0.1]] as [number, number][]).entries())
            B(-0.1, G + 0.26 + i * 0.05, -0.12, w, 0.05, deep, i % 2 ? "#b8553a" : "#c8643f");
          B(-0.02, G, 0.134, 0.09, 0.19, 0.008, "#6b4a2f");
          win(-0.26, G + 0.08, 0.134, 0.14, 0.11);
          B(0.33, G + 0.2, 0.1, 0.28, 0.02, 0.42, "#d9d6cf");
          for (const dz of [-0.08, 0.29]) B(0.45, G, dz, 0.016, 0.2, 0.016, "#7f8a8f");
          carZ(0.33, 0.12, paint);
          for (const s of [-1, 1]) B(-0.42 + s * 0.03, G, -0.36, 0.012, 0.2, 0.012, "#7f8a8f");
          D(-0.42, G + 0.2, -0.36, 0.05, 0.1, "#3f8fc0");
          B(-0.405, G + 0.1, -0.05, 0.03, 0.06, 0.1, "#c8ccd0");
          tree(-0.36, 0.3, 1.1);
          if (rich) for (const dx of [-0.16, -0.08]) S(dx, G + 0.03, 0.2, 0.035, "#e86fb8");
          return true;
        }
        // Two-storey modern house: flat roofs, roof terrace over the garage, hedge and driveway.
        lot("#86b866");
        B(0.26, G, 0.3, 0.3, 0.008, 0.36, "#c9c6ba");
        B(-0.06, G, -0.14, 0.7, 0.24, 0.46, white);
        B(-0.16, G + 0.24, -0.18, 0.5, 0.22, 0.38, wall);
        B(-0.16, G + 0.46, -0.16, 0.58, 0.03, 0.46, "#5a6570");
        B(0.2, G + 0.24, -0.14, 0.2, 0.012, 0.44, "#a9784a");
        B(0.2, G + 0.25, 0.08, 0.2, 0.07, 0.008, "#7fb6d6");
        B(0.295, G + 0.25, -0.14, 0.008, 0.07, 0.44, "#7fb6d6");
        B(-0.2, G + 0.03, 0.094, 0.3, 0.17, 0.008, glass);
        light(x - 0.2, G + 0.115, z + 0.104, 0.28, 0.15);
        B(0.06, G, 0.094, 0.08, 0.19, 0.008, "#8a5f3c");
        win(-0.16, G + 0.3, 0.014, 0.3, 0.11);
        B(0.2, G, 0.094, 0.18, 0.18, 0.008, "#aeb4b8");
        carZ(0.26, 0.3, paint);
        B(-0.28, G, 0.45, 0.4, 0.07, 0.05, "#4f8a45");
        tree(-0.38, 0.26, 1.2);
        B(0.06, G, 0.42, 0.02, 0.09, 0.02, "#51606b");
        B(0.06, G + 0.09, 0.42, 0.05, 0.035, 0.04, "#c8372d");
        if (rich) {
          B(-0.2, G + 0.49, -0.26, 0.2, 0.012, 0.16, "#22303a");
          B(0.38, G + 0.02, -0.36, 0.08, 0.1, 0.06, "#c8ccd0");
        }
        return true;
      }
      case "townhouse": {
        // Tier 2 home: a terrace of three narrow units, each with a gate, carport and balcony.
        const v = o.v ?? 0,
          pastel = ["#f0dcc8", "#dfe8dc", "#f3e6b8", "#e6d3d9", "#d6e2ec", "#eadfce"],
          accent = ["#e2783b", "#2f7f9c", "#8a6fd0"],
          cars = ["#e9e6de", "#3f8fc0", "#d6262b", "#22272b", "#b9c0c4"],
          tile = ["#b8553a", "#8a563b", "#5a7fa0"][n % 3],
          floors = v === 1 ? 3 : 2,
          fh = 0.22,
          H = floors * fh;
        lot("#b9b2a2");
        for (let u = 0; u < 3; u++) {
          const dx = -0.32 + u * 0.32,
            col = v === 1 ? (u % 2 ? "#eceae4" : "#dcdad2") : pastel[(n + u * 2) % pastel.length];
          B(dx, G, -0.16, 0.31, H, 0.5, col);
          B(dx - 0.08, G, 0.094, 0.07, 0.16, 0.008, "#6b4a2f");
          win(dx + 0.06, G + 0.06, 0.094, 0.1, 0.1);
          for (let f = 1; f < floors; f++) {
            win(dx, G + f * fh + 0.05, 0.094, 0.18, 0.11);
            B(dx, G + f * fh - 0.01, 0.13, 0.27, 0.02, 0.08, "#d9d6cf");
            if (rich) B(dx, G + f * fh + 0.01, 0.168, 0.27, 0.055, 0.008, v === 1 ? "#7fb6d6" : "#51606b");
          }
          if (u) B(dx - 0.16, G, 0.1, 0.014, H, 0.03, "#bdb7a8");
          if (v === 1) {
            // Modern flat-roofed row: a coloured fin per unit and water tanks on the roof.
            B(dx + 0.13, G + fh, 0.105, 0.02, H - fh, 0.03, accent[(n + u) % 3]);
            D(dx + 0.06, G + H + 0.03, -0.3, 0.04, 0.09, "#3f8fc0");
            if (rich) B(dx - 0.06, G + H + 0.03, -0.1, 0.1, 0.06, 0.08, "#c8ccd0");
          }
          if (v === 2)
            // Each unit has its own gable facing the street.
            for (let i = 0; i < 4; i++) B(dx, G + H + i * 0.045, -0.16, 0.31 - i * 0.085, 0.045, 0.52, i % 2 ? tile : "#a04f33");
          // Front yard: carport on posts, a car or a scooter, gate between piers.
          B(dx, G + 0.17, 0.34, 0.27, 0.012, 0.2, v === 1 ? "#aeb4b8" : "#8fa6b3");
          for (const s of [-1, 1]) B(dx + s * 0.125, G, 0.43, 0.012, 0.17, 0.012, "#7f8a8f");
          if ((n + u) % 3) {
            B(dx + 0.03, G + 0.02, 0.33, 0.11, 0.07, 0.22, cars[(n + u * 2) % cars.length]);
            B(dx + 0.03, G + 0.09, 0.32, 0.1, 0.04, 0.11, glass);
          } else {
            B(dx + 0.05, G, 0.34, 0.04, 0.06, 0.14, cars[(n + u) % cars.length]);
            if (rich) S(dx - 0.08, G + 0.05, 0.38, 0.04, "#4f9a45");
          }
          B(dx, G, 0.478, 0.2, 0.07, 0.01, "#51606b");
          B(dx - 0.155, G, 0.478, 0.03, 0.1, 0.02, "#e6e0d0");
        }
        if (v === 0) for (const [i, deep] of [0.62, 0.46, 0.28, 0.1].entries()) B(0, G + H + i * 0.045, -0.16, 0.98, 0.045, deep, i % 2 ? "#a04f33" : tile);
        if (v === 1) B(0, G + H, -0.16, 0.96, 0.03, 0.52, "#8f999d");
        return true;
      }
      case "shoptop": {
        // Variation above the shopfront for shops and three-storey shophouses.
        const v = o.v ?? 0,
          tall = o.kind === "home",
          top = tall ? 1.72 : 0.695,
          tile = ["#b8553a", "#8a563b", "#9c4a32"][n % 3];
        if (v === 0) {
          // Flat roof: stair hut, air-conditioner units, a satellite dish and washing on a line.
          if (tall) {
            B(0.26, top, -0.2, 0.28, 0.2, 0.3, "#d9d2c2");
            B(0.26, top + 0.2, -0.2, 0.32, 0.025, 0.34, "#9a6a52");
            for (const dx of [-0.36, 0.06]) B(dx, top, 0.24, 0.012, 0.18, 0.012, "#7f8a8f");
            if (rich) for (const [i, c] of ["#e86f5a", "#f3f1ea", "#4fb0a8", "#f0c64a"].entries()) B(-0.3 + i * 0.09, top + 0.08, 0.24, 0.07, 0.09, 0.006, c);
          } else {
            B(-0.28, top, -0.2, 0.2, 0.1, 0.16, "#c8ccd0");
            B(-0.02, top, -0.24, 0.12, 0.08, 0.1, "#c8ccd0");
          }
          S(tall ? -0.3 : 0.1, top + 0.07, -0.02, 0.06, "#dfe6ea", 0.5);
        } else if (v === 1) {
          if (tall) {
            // Pitched tiled roof and a balcony with plants on each upper floor.
            for (const [i, deep] of [0.86, 0.66, 0.44, 0.2].entries()) B(0, top + i * 0.06, 0, 0.98, 0.06, deep, i % 2 ? "#a04f33" : tile);
            for (const y of [0.84, 1.28]) {
              B(0, y, 0.455, 0.84, 0.025, 0.1, "#e9e6de");
              B(0, y + 0.025, 0.5, 0.84, 0.07, 0.008, "#51606b");
              if (rich) for (const dx of [-0.34, 0.32]) S(dx, y + 0.07, 0.46, 0.04, "#4f9a45");
            }
          } else {
            // A living floor above the shop with shuttered windows, a balcony and a tiled roof.
            B(0, top, -0.06, 0.88, 0.36, 0.6, ["#f0dcc8", "#dfe8dc", "#f3e6b8", "#e6d3d9"][n % 4]);
            for (const dx of [-0.22, 0.22]) {
              win(dx, top + 0.1, 0.242, 0.16, 0.17);
              if (rich) for (const s of [-1, 1]) B(dx + s * 0.105, top + 0.1, 0.244, 0.04, 0.17, 0.008, "#3f7f6a");
            }
            B(0, top, 0.33, 0.9, 0.02, 0.16, "#d9d6cf");
            B(0, top + 0.02, 0.405, 0.9, 0.07, 0.008, "#51606b");
            for (const [i, deep] of [0.74, 0.54, 0.32, 0.1].entries()) B(0, top + 0.36 + i * 0.05, -0.06, 0.96, 0.05, deep, i % 2 ? "#a04f33" : tile);
          }
        } else {
          // Roof terrace: railing, a pergola with slats, planters, and parasols over the shop.
          B(0, top, 0.4, 0.94, 0.08, 0.012, "#51606b");
          for (const s of [-1, 1]) B(s * 0.47, top, 0, 0.012, 0.08, 0.8, "#51606b");
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(-0.18 + sx * 0.2, top, -0.14 + sz * 0.16, 0.022, 0.24, 0.022, "#8a5f3c");
          for (let i = 0; i < (rich ? 5 : 2); i++) B(-0.18, top + 0.24, -0.3 + i * (rich ? 0.08 : 0.32), 0.48, 0.016, 0.03, "#a9784a");
          for (const dx of [-0.4, 0.4]) {
            B(dx, top, 0.3, 0.1, 0.05, 0.14, "#8a563b");
            S(dx, top + 0.09, 0.3, 0.06, "#4f9a45", 0.8);
          }
          if (tall) {
            B(0.28, top, -0.22, 0.24, 0.14, 0.2, "#c8ccd0");
            D(0.28, top + 0.14, -0.22, 0.06, 0.1, "#3f8fc0");
          } else {
            B(0.26, top, 0.04, 0.012, 0.2, 0.012, "#d9d9d6");
            S(0.26, top + 0.2, 0.04, 0.14, ["#e2783b", "#2f7f9c", "#d6262b"][n % 3], 0.3);
            B(0.26, top + 0.07, 0.04, 0.1, 0.012, 0.1, "#dfe6ea");
          }
        }
        return false;
      }
      case "towertop": {
        // Roof and podium dressing for the glass towers; the tower body is drawn by the caller.
        const kind = o.kind ?? "tower",
          top = (o.top ?? 1) + 0.08,
          w = o.w ?? 0.8,
          d = o.d ?? 0.7;
        // Planters along the podium roof.
        if (rich) for (const dx of [-0.42, -0.14, 0.14, 0.42]) S(dx, 0.75, 0.43, 0.04, dx > 0 ? "#4f9a45" : "#3f8a4a");
        if (kind === "luxury") {
          // Rooftop pool on a timber deck, a pergola, loungers and trees.
          B(0, top, 0, w, 0.02, d, "#c9a36b");
          B(w * 0.1, top + 0.02, d * 0.14, w * 0.55, 0.02, d * 0.34, "#3fc3df");
          for (const sx of [-1, 1]) for (const sz of [-1, 1]) B(-w * 0.26 + sx * w * 0.14, top, -d * 0.28 + sz * d * 0.12, 0.016, 0.16, 0.016, "#8a5f3c");
          for (let i = 0; i < 3; i++) B(-w * 0.26, top + 0.16, -d * 0.4 + i * d * 0.12, w * 0.34, 0.012, 0.02, "#a9784a");
          for (const dx of [-0.36, 0.36]) {
            B(dx * w, top, -d * 0.36, 0.014, 0.1, 0.014, "#6b4a2f");
            S(dx * w, top + 0.15, -d * 0.36, 0.06, "#4f9a45", 0.9);
          }
          if (rich) for (const dx of [-0.1, 0.05, 0.2]) B(dx * w, top + 0.02, -d * 0.12, 0.04, 0.015, 0.09, white);
        } else if (kind === "techoffice") {
          // Solar panels, a satellite dish and a cooling unit.
          for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) B((i - 1) * w * 0.3, top + 0.02, -d * 0.24 + j * d * 0.3, w * 0.26, 0.012, d * 0.24, "#1f3a5f");
          B(w * 0.3, top, d * 0.32, 0.016, 0.1, 0.016, "#7f8a8f");
          S(w * 0.3, top + 0.13, d * 0.32, 0.07, "#dfe6ea", 0.5);
          B(-w * 0.28, top, d * 0.32, w * 0.22, 0.08, d * 0.14, "#c8ccd0");
        } else if (kind === "hotel") {
          // Taxi under the entrance canopy and a row of flags on the podium.
          B(0.02, 0.13, 0.62, 0.24, 0.07, 0.1, "#f0c64a");
          B(0, 0.2, 0.62, 0.12, 0.04, 0.09, "#2f9a4a");
          for (const [i, c] of ["#c8102e", "#1c2f6b", "#f0c64a"].entries()) {
            B(-0.34 + i * 0.1, 0.71, 0.4, 0.012, 0.3, 0.012, "#d9d9d6");
            B(-0.305 + i * 0.1, 0.92, 0.4, 0.06, 0.08, 0.006, c);
          }
        } else if (o.v === 3 || o.v === 0) {
          // Office tower: cooling towers and an aircraft-warning mast.
          for (const dx of [0.14, 0.3]) D(dx * w, top, -d * 0.3, 0.05, 0.08, "#b9c0c4");
          B(-w * 0.36, top, d * 0.34, 0.012, 0.5, 0.012, "#d9dde0");
          B(-w * 0.36, top + 0.5, d * 0.34, 0.03, 0.03, 0.03, "#ff3924");
        }
        return false;
      }
      case "conference": {
        // Convention hall: long vaulted roof, glass front, flag row, fountain plaza and a coach.
        lot(paving);
        B(0, G, -0.14, 0.94, 0.4, 0.62, "#e9e6de");
        for (let i = 0; i < 5; i++) B(0, G + 0.4 + i * 0.04, -0.14, 0.98 - i * 0.17, 0.04, 0.7, i % 2 ? "#9fb0bb" : "#b3c1ca");
        B(0, G + 0.04, 0.174, 0.82, 0.32, 0.012, "#7fb6d6");
        light(x, G + 0.2, z + 0.184, 0.78, 0.28);
        for (let i = -3; i <= 3; i++) B(i * 0.13, G + 0.04, 0.18, 0.012, 0.32, 0.02, "#dfe6ea");
        B(0, G + 0.3, 0.27, 0.46, 0.025, 0.18, "#3a4650");
        for (const dx of [-0.2, 0.2]) B(dx, G, 0.34, 0.02, 0.3, 0.02, "#8f999d");
        for (const [i, c] of ["#c8102e", "#f0c64a", "#2f9a4a", "#2f6fb5", "#e86fb8"].entries()) {
          B(-0.44 + i * 0.07, G, 0.45, 0.01, 0.34, 0.01, "#d9d9d6");
          B(-0.415 + i * 0.07, G + 0.25, 0.45, 0.045, 0.08, 0.006, c);
        }
        D(0.34, G, 0.38, 0.09, 0.03, "#c9c6ba");
        D(0.34, G + 0.03, 0.38, 0.07, 0.008, "#4fc3df");
        B(0.34, G + 0.03, 0.38, 0.014, 0.08, 0.014, "#dff3f5");
        B(0.06, G + 0.02, 0.42, 0.26, 0.1, 0.1, "#2f6fb5");
        B(0.06, G + 0.08, 0.42, 0.262, 0.035, 0.09, glass);
        return true;
      }
      case "hostel": {
        // Budget hostel: a bright three-storey block, rows of small bunk-room windows, a blade
        // sign, bicycles out front and a roof terrace with parasols.
        const tone = ["#f0c64a", "#4fb0a8", "#e86f5a"][n % 3];
        lot("#b9b2a2");
        B(0, G, -0.12, 0.82, 0.66, 0.6, tone);
        for (const f of [1, 2]) B(0, G + f * 0.22 - 0.01, -0.12, 0.84, 0.02, 0.62, white);
        for (const f of [1, 2]) for (let i = 0; i < 5; i++) win(-0.3 + i * 0.15, G + f * 0.22 + 0.05, 0.184, 0.09, 0.1);
        B(-0.14, G, 0.184, 0.4, 0.17, 0.012, "#2a3238");
        light(x - 0.14, G + 0.09, z + 0.194, 0.36, 0.13);
        for (let i = 0; i < 5; i++) B(-0.3 + i * 0.08, G + 0.18, 0.24, 0.08, 0.02, 0.12, i % 2 ? white : "#d6262b");
        B(0.24, G, 0.184, 0.1, 0.18, 0.012, "#6b4a2f");
        B(0.44, G + 0.2, 0.2, 0.03, 0.42, 0.1, "#22272b");
        light(x + 0.44, G + 0.41, z + 0.252, 0.025, 0.38);
        B(0, G + 0.66, -0.12, 0.86, 0.03, 0.64, "#8f999d");
        B(0, G + 0.69, 0.19, 0.84, 0.07, 0.01, "#51606b");
        B(-0.26, G + 0.69, -0.3, 0.24, 0.18, 0.2, white);
        for (const [i, dx] of [-0.02, 0.26].entries()) {
          B(dx, G + 0.69, 0, 0.012, 0.18, 0.012, "#d9d9d6");
          S(dx, G + 0.87, 0, 0.12, ["#d6262b", "#2f6fb5", "#2f9a4a"][(n + i) % 3], 0.3);
          B(dx, G + 0.74, 0, 0.09, 0.012, 0.09, "#dfe6ea");
        }
        for (let i = 0; i < 4; i++) {
          B(0.08 + i * 0.07, G, 0.4, 0.012, 0.07, 0.14, ["#d6262b", "#22272b", "#2f6fb5", "#f0c64a"][i]);
          B(0.08 + i * 0.07, G + 0.07, 0.36, 0.04, 0.012, 0.012, "#22272b");
        }
        tree(-0.4, 0.38, 0.9);
        return true;
      }
      case "socialflat": {
        // Public housing slab: open access galleries with washing, a stair tower, roof water
        // tanks, and a playground and bike parking at its foot.
        const floors = 8,
          fh = 0.2,
          H = floors * fh;
        lot("#a9b59a");
        B(-0.04, G, -0.16, 0.88, H, 0.44, n % 2 ? "#d9d2c2" : "#cfd3c6");
        for (let f = 0; f < floors; f++) {
          const y = G + f * fh;
          B(-0.04, y + fh - 0.02, 0.09, 0.88, 0.02, 0.07, "#c4bca9");
          B(-0.04, y + fh, 0.122, 0.88, 0.05, 0.008, "#8f999d");
          for (let i = 0; i < 4; i++) {
            const dx = -0.38 + i * 0.22;
            B(dx, y + 0.02, 0.064, 0.05, 0.13, 0.008, ["#5a7fa0", "#8a563b", "#5d8f79"][(n + f + i) % 3]);
            if ((f + i + n) % 2) win(dx + 0.09, y + 0.07, 0.064, 0.08, 0.08);
          }
          if (rich && f) for (const [i, c] of ["#e86f5a", "#f3f1ea", "#4fb0a8"].entries()) if ((n + f * 3 + i) % 3) B(-0.3 + i * 0.25 + (f % 2) * 0.08, y + 0.005, 0.13, 0.07, 0.045, 0.006, c);
        }
        B(0.42, G, 0.02, 0.14, H + 0.12, 0.3, "#bfb7a4");
        for (let f = 0; f < floors; f++) B(0.42, G + f * fh + 0.08, 0.172, 0.05, 0.07, 0.006, glass);
        B(-0.04, G + H, -0.16, 0.9, 0.03, 0.46, "#8f999d");
        for (const dx of [-0.3, -0.1, 0.1]) D(dx, G + H + 0.03, -0.24, 0.05, 0.1, "#c8ccd0");
        // Playground: slide, swing frame, tree; then a row of motorbikes.
        B(-0.36, G, 0.36, 0.03, 0.14, 0.03, "#d6262b");
        for (let i = 0; i < 3; i++) B(-0.3 + i * 0.05, G + 0.1 - i * 0.04, 0.36, 0.06, 0.02, 0.06, "#f0c64a");
        for (const dx of [-0.12, 0.04]) B(dx, G, 0.4, 0.014, 0.15, 0.014, "#2f6fb5");
        B(-0.04, G + 0.15, 0.4, 0.18, 0.014, 0.014, "#2f6fb5");
        B(-0.04, G + 0.04, 0.4, 0.05, 0.012, 0.03, "#22272b");
        tree(-0.42, 0.22, 1.1);
        for (let i = 0; i < 4; i++) B(0.16 + i * 0.07, G, 0.36, 0.035, 0.06, 0.13, ["#d6262b", "#22272b", "#2f6fb5", "#b9c0c4"][(n + i) % 4]);
        return true;
      }
    }
    return false;
  }
  return { draw, clear, flush, frame };
}
