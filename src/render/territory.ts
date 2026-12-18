import * as T from "three";
import { world as w, territory as rules } from "../config/balance";
import { owned, buyable, isOpen } from "../sim/territory";
import { th } from "../i18n/th";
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
  // On the open map there is no shading: only faint district names that face the camera and
  // appear when the camera is high.
  const names = new T.Group(),
    l = rules.labels;
  names.visible = false;
  scene.add(names);
  const label = (text: string) => {
    const lc = document.createElement("canvas"),
      lg = lc.getContext("2d")!;
    lc.width = 512;
    lc.height = 128;
    lg.font = '600 72px "Noto Sans Thai", sans-serif';
    lg.textAlign = "center";
    lg.textBaseline = "middle";
    lg.lineWidth = 10;
    lg.strokeStyle = "rgba(10,30,40,.8)";
    lg.strokeText(text, 256, 64);
    lg.fillStyle = "#ffffff";
    lg.fillText(text, 256, 64);
    const map = new T.CanvasTexture(lc);
    map.colorSpace = T.SRGBColorSpace;
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false, opacity: 0 }));
    sprite.scale.set(l.width, l.width / 4, 1);
    sprite.renderOrder = 2;
    return sprite;
  };
  let open = false;
  const frame = (height: number) => {
    if (!open) return;
    const o = l.alpha * Math.min(1, Math.max(0, (height - l.near) / (l.far - l.near)));
    names.visible = o > 0.01;
    for (const n of names.children) ((n as T.Sprite).material as T.SpriteMaterial).opacity = o;
  };
  const draw = (city: City) => {
    const mine = owned(city),
      next = buyable(city),
      id = isOpen(city) ? "open" : mine.join(",") + "|" + next.join(",");
    if (id === tag) return;
    tag = id;
    open = isOpen(city);
    sheet.visible = !open;
    names.visible = false;
    if (open) {
      if (!names.children.length)
        for (let d = 0; d < cols * cols; d++) {
          const n = label(th.areas[d] ?? "");
          n.position.set(((d % cols) + 0.5) * w.district - w.size / 2, l.lift, (Math.floor(d / cols) + 0.5) * w.district - w.size / 2);
          names.add(n);
        }
      return;
    }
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
  return Object.assign(draw, { frame });
}
