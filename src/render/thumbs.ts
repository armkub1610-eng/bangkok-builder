import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { buildings } from "./buildings";
import { create, key, type Cell, type City, type Tool } from "../sim/city";
import { visual } from "../config/balance";

// Small pictures of each building for the build menu, so the player sees what a tool makes
// before placing it. Each picture is drawn once with the same code that draws the city, in a
// separate tiny renderer, and then kept as an image.
const roads = ["soi", "road", "avenue", "boulevard", "expressway", "track"],
  mods = ["walk", "lamp", "cctv", "pipe", "buried"],
  cache = new Map<string, string>();
let studio:
  | { renderer: T.WebGLRenderer; scene: T.Scene; camera: T.PerspectiveCamera; view: ReturnType<typeof buildings>; base: City }
  | undefined;
function open() {
  if (studio) return studio;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = visual.thumb.size;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(0xfff0cd, 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(1024);
  sun.shadow.normalBias = 0.012;
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 40 });
  // Glass needs something to reflect, otherwise it turns black.
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = visual.thumb.light;
  scene.add(new T.HemisphereLight(0xfffbee, 0x9fb4bf, 0.9), sun, sun.target);
  const base = { ...create(0, 1, false), cells: {}, water: true, fixed: false };
  studio = { renderer, scene, camera: new T.PerspectiveCamera(30, 1, 0.1, 200), view: buildings(scene), base };
  return studio;
}
// The cells that show a tool: a short stretch for roads, a road carrying the add-on for add-ons,
// otherwise one tile of that building.
function sample(tool: Tool): Cell[] {
  const [x, z] = visual.thumb.at,
    cell = (dx: number, kind: string, extra: Partial<Cell> = {}) => ({ x: x + dx, z, kind, tier: 1, age: 0, ...extra }) as Cell;
  if (roads.includes(tool)) return [-1, 0, 1].map((d) => cell(d, tool));
  if (mods.includes(tool)) return [-1, 0, 1].map((d) => cell(d, "road", d ? {} : { mods: [tool] } as Partial<Cell>));
  if (tool === "signal") return [-1, 0, 1].map((d) => cell(d, "road", d ? {} : { signal: true }));
  if (tool === "flat") return [cell(0, "flat", { lot: key(x, z) } as Partial<Cell>)];
  return [cell(0, tool)];
}
export function thumb(tool: Tool): string {
  const hit = cache.get(tool);
  if (hit !== undefined) return hit;
  // Road pictures leave out the power poles so the road itself fills the card.
  const url = picture(sample(tool), !roads.includes(tool));
  cache.set(tool, url);
  return url;
}
// A picture of any set of cells, used for the menu and for checking models of every tier.
export function picture(cells: Cell[], wires = true): string {
  let url = "";
  try {
    const s = open(),
      box = new T.Box3();
    s.view.update({ ...s.base, water: wires, cells: Object.fromEntries(cells.map((c) => [key(c.x, c.z), c])) });
    s.view.frame(1, true);
    // Frame whatever was drawn for this tool.
    s.scene.traverse((o) => {
      const mesh = o as T.InstancedMesh;
      if (!mesh.isInstancedMesh || !mesh.count || !mesh.visible || mesh.userData.skipBounds) return;
      mesh.computeBoundingBox();
      if (mesh.boundingBox && !mesh.boundingBox.isEmpty()) box.union(mesh.boundingBox);
    });
    if (!box.isEmpty()) {
      const centre = box.getCenter(new T.Vector3()),
        radius = Math.max(0.8, box.getSize(new T.Vector3()).length() / 2);
      s.camera.position.copy(centre).add(new T.Vector3(0.75, 0.62, 1).normalize().multiplyScalar(radius * 3.35));
      s.camera.lookAt(centre);
      s.camera.updateMatrixWorld();
      s.scene.traverse((o) => {
        if (o instanceof T.DirectionalLight) {
          o.position.copy(centre).add(new T.Vector3(-6, 11, 8));
          o.target.position.copy(centre);
        }
      });
      s.renderer.render(s.scene, s.camera);
      url = s.renderer.domElement.toDataURL("image/png");
    }
  } catch {
    url = "";
  }
  return url;
}
