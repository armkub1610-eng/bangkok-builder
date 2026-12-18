import * as T from "three";
import { streetNames } from "../i18n/th";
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
export function streets(scene: T.Scene) {
  const windows = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ color: 0xffd386, transparent: true }),
    visual.windows,
  );
  const signs = streetNames.map((label, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const g = canvas.getContext("2d")!;
    const paint = () => {
      g.fillStyle = ["#bd283c", "#027f74", "#772b84"][i];
      g.fillRect(0, 0, 256, 64);
      g.strokeStyle = "#ffda80";
      g.lineWidth = 4;
      g.strokeRect(3, 3, 250, 58);
      g.fillStyle = "white";
      g.font = 'bold 39px "Noto Sans Thai"';
      g.textAlign = "center";
      g.fillText(label, 128, 46, 232);
    };
    paint();
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    document.fonts.ready.then(() => {
      paint();
      map.needsUpdate = true;
    });
    return new T.InstancedMesh(
      new T.PlaneGeometry(0.8, 0.2),
      new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
      visual.signs,
    );
  });
  const all = [windows, ...signs];
  scene.add(...all);
  const m = new T.Matrix4();
  function clear() {
    for (const o of all) o.count = 0;
  }
  clear();
  function flush() {
    for (const o of all) {
      o.instanceMatrix.needsUpdate = true;
      o.computeBoundingSphere();
    }
  }
  function light(x: number, y: number, z: number, w: number, h: number) {
    if (windows.count < visual.windows)
      windows.setMatrixAt(
        windows.count++,
        m.makeScale(w, h, 0.018).setPosition(x, y, z),
      );
  }
  function draw(c: Cell, cube: Box, horizontal: boolean) {
    const x = c.x + 0.5,
      z = c.z + 0.5,
      k = c.kind,
      n = Math.abs(c.x * 17 + c.z * 13);
    if (["main", "avenue", "boulevard", "road"].includes(k)) {
      for (const d of [-1, 1])
        cube(
          x + (horizontal ? 0 : d * 0.476),
          0.12,
          z + (horizontal ? d * 0.476 : 0),
          horizontal ? 1 : 0.05,
          0.06,
          horizontal ? 0.05 : 1,
          n % 2 ? "#f9f5df" : "#db3829",
        );
      if (n % 5 === 0) {
        cube(x - 0.39, 0.72, z - 0.39, 0.03, 1.4, 0.03, "#566068");
        for (const [i, col] of [
          "#c93535",
          "#fff",
          "#25336e",
          "#25336e",
          "#fff",
          "#c93535",
        ].entries())
          cube(x - 0.21, 1.39 - i * 0.036, z - 0.39, 0.35, 0.037, 0.018, col);
      }
      return false;
    }
    if ((k === "shop" && c.tier) || (k === "home" && c.tier === 3)) {
      const board = signs[n % signs.length];
      if (board.count < visual.signs)
        board.setMatrixAt(
          board.count++,
          m.makeTranslation(x, k === "shop" ? 0.7 : 0.72, z + 0.51),
        );
      light(x, 0.3, z + 0.423, 0.62, 0.18);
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
    if (k === "home" && c.tier === 1)
      for (const side of [-1, 1])
        light(x + side * 0.2, 0.42, z + 0.324, 0.12, 0.12);
    if (k === "home" && c.tier === 2)
      light(x - 0.2, 0.86, z + 0.364, 0.18, 0.17);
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
      const floors = k === "tower" ? 14 : k === "hostel" ? 3 : 7;
      cube(x, 0.36, z, 0.97, 0.7, 0.92, "#d2d3cb");
      for (let i = 0; i < floors; i++) {
        const y = 0.83 + i * 0.32,
          w = i > floors * 0.75 ? 0.62 : 0.8;
        cube(x, y, z, w, 0.31, 0.72, "#386079");
        cube(x, y + 0.14, z, w + 0.05, 0.04, 0.78, "#d7dbcd");
        for (let j = 0; j < 3; j++)
          if ((n + j + i) % 3)
            light(x + (j - 1) * 0.195, y, z + 0.37, 0.15, 0.17);
      }
      cube(x, 1 + floors * 0.32, z, 0.4, 0.38, 0.42, "#8b9aa5");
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
      if (!["track", "bridge"].includes(k)) {
        for (const d of [-0.4, 0.4])
          cube(x + d, y + 0.34, z, 0.06, 0.69, 0.07, "#cfdfdf");
        for (let i = -4; i <= 4; i++)
          cube(
            x,
            y + 0.81 - i * i * 0.013,
            z + i * 0.115,
            1,
            0.055,
            0.122,
            "#479ab0",
          );
      }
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
        "weekend",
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
  return {
    draw,
    clear,
    flush,
    frame(day: number, near: boolean) {
      windows.visible = day < 0.97;
      windows.material.opacity = 1 - day;
      for (const sign of signs) {
        sign.visible = near;
        sign.material.color.setScalar(1.7 - day * 0.85);
      }
    },
  };
}
