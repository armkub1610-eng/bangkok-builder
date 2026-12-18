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
  for (const o of [drums, balls]) o.castShadow = o.receiveShadow = true;
  puffs.frustumCulled = false;
  scene.add(drums, balls, puffs);
  function clear() {
    drums.count = balls.count = puffs.count = 0;
    stacks.length = 0;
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
  function draw(k: string, x: number, z: number, n: number, cube: Box, light: Light): boolean {
    // All helpers take offsets from the tile centre and a bottom height, not a centre height.
    const B = (dx: number, y: number, dz: number, w: number, h: number, d: number, c: string) =>
        cube(x + dx, y + h / 2, z + dz, w, h, d, c),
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
        B(0.34, G, 0.26, 0.2, 0.24, 0.26, "#e6ecef");
        B(0.34, G + 0.24, 0.26, 0.24, 0.04, 0.3, "#5d8f79");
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
      case "court":
      case "crimecourt": {
        lot(paving);
        const crime = k === "crimecourt", wall = crime ? "#ddd6c6" : "#efe9dc";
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
        stack(0.38, -0.32, 0.05, tex ? 0.75 : 1, "#d9d6cf", tex ? "#3f8fc0" : "#c8372d");
        for (const dx of [-0.32, -0.1]) B(dx, G, 0.145, 0.16, 0.24, 0.012, "#51606b");
        win(0.14, G + 0.16, 0.145, 0.16, 0.1);
        B(-0.2, G, 0.2, 0.44, 0.06, 0.1, "#aeb4b8");
        // Delivery truck at the dock.
        B(-0.1, G + 0.03, 0.36, 0.3, 0.16, 0.14, tex ? "#e6b8a8" : "#e9e6de");
        B(0.11, G + 0.03, 0.36, 0.1, 0.11, 0.14, "#2f6fb5");
        for (const dx of [-0.18, 0.1]) B(dx, G, 0.36, 0.06, 0.04, 0.15, "#22272b");
        D(0.38, G, 0.08, 0.07, 0.24, tex ? "#bfd9cf" : "#e2b93b");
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
    }
    return false;
  }
  return { draw, clear, flush, frame };
}
