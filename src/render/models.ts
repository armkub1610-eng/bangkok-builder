import * as T from "three";
import { visual as v } from "../config/balance";
import type { City } from "../sim/city";

// Bake each local node transform once, then share geometry and materials across agents.
function batch(scene: T.Scene, file: string, capacity: number, height: number) {
  const pieces: T.InstancedMesh[] = [];
  const matrix = new T.Matrix4(),
    scale = new T.Vector3(),
    rotation = new T.Quaternion(),
    axis = new T.Vector3(0, 1, 0);
  let count = 0;
  async function load() {
    const { GLTFLoader } =
      await import("three/examples/jsm/loaders/GLTFLoader.js");
    const model = (
      await new GLTFLoader().loadAsync(
        import.meta.env.BASE_URL + "models/" + file + ".glb",
      )
    ).scene;
    model.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(model),
      center = bounds.getCenter(new T.Vector3());
    const factor = height / (bounds.max.y - bounds.min.y);
    model.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      const geom = obj.geometry
        .clone()
        .applyMatrix4(obj.matrixWorld)
        .translate(-center.x, -bounds.min.y, -center.z)
        .scale(factor, factor, factor);
      const inst = new T.InstancedMesh(geom, obj.material, capacity);
      inst.count = 0;
      inst.castShadow = true;
      scene.add(inst);
      pieces.push(inst);
    });
  }
  void load().catch(() => {
    for (const p of pieces) scene.remove(p);
    pieces.length = 0;
  });
  const pos = new T.Vector3();
  return {
    begin() {
      count = 0;
    },
    put(x: number, y: number, z: number, angle: number, grow = 1) {
      if (!pieces.length || count >= capacity) return false;
      matrix.compose(
        pos.set(x, y, z),
        rotation.setFromAxisAngle(axis, angle),
        scale.setScalar(grow),
      );
      for (const p of pieces) p.setMatrixAt(count, matrix);
      count++;
      return true;
    },
    end() {
      for (const p of pieces) {
        p.count = count;
        p.instanceMatrix.needsUpdate = true;
        if (count) p.computeBoundingSphere();
      }
    },
  };
}
export function modelFleet(scene: T.Scene) {
  const cars = batch(scene, "sedan", v.nearCars, 0.145),
    trees = batch(scene, "tree_palm", v.props, 1.75),
    people = batch(scene, "character-a", v.props, 0.23);
  let sites: City["cells"][string][] = [];
  const point = new T.Vector3();
  return {
    cars,
    set(s: City) {
      sites = Object.values(s.cells).filter((c) =>
        [
          "main",
          "park",
          "shop",
          "clinic",
          "temple",
          "beach",
          "market",
          "busstop",
          "resort",
          "skystation",
        ].includes(c.kind),
      );
    },
    frame(camera: T.Camera, h: number, enabled: boolean) {
      trees.begin();
      people.begin();
      if (enabled)
        for (const c of sites) {
          const x = c.x + 0.5,
            z = c.z + 0.5;
          if (camera.position.distanceTo(point.set(x, 0, z)) > v.detail)
            continue;
          if (c.kind === "main") {
            if (c.x % 6 === 0) trees.put(x, 0, z - 0.48, c.x);
            if (c.x % 3 !== 0)
              people.put(
                x + 0.34 * Math.sin(h * 42 + c.x),
                0.13,
                z + (c.x % 2 ? 0.39 : -0.39),
                (Math.sign(Math.cos(h * 42 + c.x)) * Math.PI) / 2,
              );
          } else {
            if (c.kind !== "shop") trees.put(x - 0.4, 0.1, z - 0.4, c.z);
            people.put(x + 0.3, 0.12, z + 0.48, c.x);
          }
        }
      trees.end();
      people.end();
    },
  };
}
