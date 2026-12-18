import * as T from "three";
import { world as w } from "../config/balance";
import { owned, buyable } from "../sim/territory";
import type { City } from "../sim/city";

// A transparent sheet over the ground: districts the player has not bought are shaded, the ones
// that can be bought next get a dashed gold edge, and the owned area is outlined.
export function territory(scene: T.Scene) {
  const c = document.createElement("canvas"),
    px = (c.width = c.height = 960),
    g = c.getContext("2d")!,
    k = px / w.size,
    cols = w.size / w.district,
    tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  const sheet = new T.Mesh(
    new T.PlaneGeometry(w.size, w.size),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }),
  );
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = 0.02;
  sheet.renderOrder = 1;
  scene.add(sheet);
  let tag = "";
  const rect = (d: number) => [
    (d % cols) * w.district * k,
    Math.floor(d / cols) * w.district * k,
    w.district * k,
    w.district * k,
  ] as const;
  return (city: City) => {
    const mine = owned(city),
      next = buyable(city),
      id = mine.join(",") + "|" + next.join(",");
    if (id === tag) return;
    tag = id;
    g.clearRect(0, 0, px, px);
    g.fillStyle = "rgba(16,50,68,0.34)";
    for (let d = 0; d < cols * cols; d++) if (!mine.includes(d)) g.fillRect(...rect(d));
    g.setLineDash([14, 10]);
    g.strokeStyle = "#ffd36b";
    g.lineWidth = 4;
    for (const d of next) g.strokeRect(...rect(d));
    g.setLineDash([]);
    g.strokeStyle = "#fff5aa";
    g.lineWidth = 6;
    for (const d of mine) g.strokeRect(...rect(d));
    tex.needsUpdate = true;
  };
}
