// Dev-only studio: photographs the real in-game models, never bundled into the game.
// URL: dev/models.html?kinds=home1,home2,shop,tower&night=1&size=360&cols=4&label=0&n=3
import "@fontsource/noto-sans-thai/700.css";
import * as T from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { buildings } from "../src/render/buildings";
import { create, key, type Cell } from "../src/sim/city";
import { all } from "../src/ui/menu";
import { ui } from "../src/i18n/th";
const q = new URLSearchParams(location.search),
  night = q.get("night") === "1",
  size = Number(q.get("size") ?? 300),
  cols = Number(q.get("cols") ?? 5),
  copies = Number(q.get("n") ?? 1),
  zoom = Number(q.get("zoom") ?? 1),
  low = q.get("low") === "1",
  extra = ["home1", "home2", "home3", "shop"],
  kinds = (q.get("kinds") ?? [...extra, ...all].join()).split(","),
  roads = ["soi", "road", "avenue", "boulevard", "expressway", "track", "skystation", "monorail"],
  mods = ["walk", "lamp", "cctv", "pipe", "buried"];
const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(size, size);
r.toneMapping = T.ACESFilmicToneMapping;
r.toneMappingExposure = 1.03;
r.shadowMap.enabled = true;
r.shadowMap.type = T.PCFShadowMap;
const scene = new T.Scene();
scene.background = new T.Color(night ? "#1a2136" : "#c3d8e4");
const sun = new T.DirectionalLight(night ? 0x8fa8d8 : 0xffebbc, night ? 0.5 : 3);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(2048);
sun.shadow.normalBias = 0.012;
sun.shadow.bias = -0.0002;
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 0.1, far: 60 });
scene.add(new T.HemisphereLight(0xfffbee, 0x9fb4bf, night ? 0.35 : 1.1), sun, sun.target);
const ground = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshLambertMaterial({ color: night ? "#39424a" : "#a7b18c" }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
const env = await new HDRLoader().loadAsync(import.meta.env.BASE_URL + (night ? "dikhololo_night" : "kloofendal_48d_partly_cloudy_puresky") + ".hdr");
env.mapping = T.EquirectangularReflectionMapping;
scene.environment = env;
scene.environmentIntensity = night ? 0.25 : 0.6;
const view = buildings(scene),
  base = { ...create(0, 1, false), cells: {}, water: true, fixed: false },
  cam = new T.PerspectiveCamera(28, 1, 0.1, 300);
await document.fonts.load('700 20px "Noto Sans Thai"', "ก");
await document.fonts.ready;
await new Promise((ok) => setTimeout(ok, 900));
const list = kinds.flatMap((k) => Array.from({ length: copies }, (_, i) => [k, i] as const));
const sheet = document.querySelector("canvas")!,
  cap = q.get("label") === "0" ? 0 : 26;
sheet.width = cols * size;
sheet.height = Math.ceil(list.length / cols) * (size + cap);
const g = sheet.getContext("2d")!;
g.fillStyle = "#20262c";
g.fillRect(0, 0, sheet.width, sheet.height);
function cells(k: string, i: number): Cell[] {
  const x = 150 + i, z = 150,
    c = (dx: number, kind: string, o = {}, dz = 0) => ({ x: x + dx, z: z + dz, kind, tier: 1, age: 0, ...o }) as Cell;
  if (k.startsWith("home")) return [c(0, "home", { tier: Number(k[4]) })];
  if (roads.includes(k)) return [-1, 0, 1].map((d) => c(d, k === "skystation" || k === "monorail" ? k : k));
  if (mods.includes(k)) return [-1, 0, 1].map((d) => c(d, "road", d ? {} : { mods: [k] }));
  if (k === "signal") return [c(0, "road", { signal: true }), c(1, "road"), c(-1, "road"), c(0, "road", {}, 1), c(0, "road", {}, -1)];
  if (k === "flat") return [c(0, "flat", { lot: key(x, z) })];
  return [c(0, k)];
}
const info: Record<string, unknown> = {};
list.forEach(([k, i], at) => {
  scene.remove(ground);
  view.update({ ...base, water: !roads.includes(k), cells: Object.fromEntries(cells(k, i).map((c) => [key(c.x, c.z), c])) } as never);
  view.frame(night ? 0 : 1, true);
  const box = new T.Box3();
  scene.traverse((o) => {
    const m = o as T.InstancedMesh;
    if (!m.isInstancedMesh || !m.count || !m.visible || m.userData.skipBounds) return;
    m.computeBoundingBox();
    if (m.boundingBox && !m.boundingBox.isEmpty()) box.union(m.boundingBox);
  });
  const c = box.getCenter(new T.Vector3()),
    rad = Math.max(0.62, box.getSize(new T.Vector3()).length() / 2);
  ground.position.set(c.x, 0.001, c.z);
  scene.add(ground);
  sun.position.copy(c).add(new T.Vector3(-9, 14, 10));
  sun.target.position.copy(c);
  cam.position.copy(c).add(new T.Vector3(0.62, 0.42, 1).normalize().multiplyScalar((rad * 4.3) / zoom));
  cam.lookAt(c);
  r.render(scene, cam);
  info[k + i] = [r.info.render.calls, r.info.render.triangles];
  const X = (at % cols) * size, Y = Math.floor(at / cols) * (size + cap);
  g.drawImage(r.domElement, X, Y, size, size);
  if (cap) {
    g.fillStyle = "#fff";
    g.font = '700 15px "Noto Sans Thai"';
    g.fillText(({ home1: "บ้านเดี่ยว", home2: "ทาวน์เฮาส์", home3: "ตึกแถวพักอาศัย", hostel: "โฮสเทล", temple: "วัด", tower: "ตึกสำนักงาน", luxury: "คอนโดหรู", hotel: "โรงแรม", ...(ui.tools as Record<string, string>) } as Record<string, string>)[k] ?? k, X + 8, Y + size + 18, size - 12);
  }
});
Object.assign(window, { info, ready: true });
