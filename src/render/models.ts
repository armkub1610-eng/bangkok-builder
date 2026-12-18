import * as T from "three";
import { visual as v } from "../config/balance";
import { road, key, type City } from "../sim/city";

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
    const { MeshoptDecoder } =
      await import("three/examples/jsm/libs/meshopt_decoder.module.js");
    const model = (
      await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .loadAsync(import.meta.env.BASE_URL + "models/" + file + ".glb")
    ).scene;
    model.updateMatrixWorld(true);
    const bounds = new T.Box3().setFromObject(model),
      center = bounds.getCenter(new T.Vector3());
    const factor = height / (bounds.max.y - bounds.min.y);
    model.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return;
      const geom = obj.geometry.clone();
      // Quantized positions cannot store the full baked world transform.
      for (const name of ["position", "normal"]) {
        const a = geom.getAttribute(name);
        if (!a || !a.normalized) continue;
        const out = new T.Float32BufferAttribute(
          new Float32Array(a.count * 3),
          3,
        );
        for (let i = 0; i < a.count; i++)
          out.setXYZ(i, a.getX(i), a.getY(i), a.getZ(i));
        geom.setAttribute(name, out);
      }
      if (file.startsWith("tree_")) {
        obj.material.metalness = 0;
        obj.material.color.set(
          obj.material.name.toLowerCase().includes("wood")
            ? "#614329"
            : "#47772d",
        );
      }
      geom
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
  void load().catch((err) => {
    if (import.meta.env.DEV) console.warn(file, err);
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
    trees = batch(scene, "tree_palm", v.props, 1.18),
    birch = batch(scene, "birch", v.props * 6, 1.27),
    parked = batch(scene, "sedan", v.props, 0.163),
    broad = batch(scene, "tree_detailed", v.props * 3, 1.02),
    bench = batch(scene, "bench", v.props, 0.16),
    poles = batch(scene, "light-curved", v.props, 1.04),
    offices = ["d", "g"].map((k, i) =>
      batch(scene, "building-" + k, v.props, i ? 1.48 : 1.18),
    ),
    people = batch(scene, "character-a", v.props, 0.23);
  const props = [trees, birch, parked, broad, bench, poles, ...offices, people];
  const parking = new Map<City["cells"][string], number>();
  let sites: City["cells"][string][] = [];
  const point = new T.Vector3(),
    sight = new T.Vector3(),
    offset = new T.Vector3();
  function clear(x: number, z: number, camera: T.Camera) {
    offset.set(x, 1, z).sub(camera.position);
    const depth = offset.dot(sight);
    return (
      offset.lengthSq() > v.treeClearance ** 2 &&
      !(
        depth > 0 &&
        depth * sight.y > -camera.position.y &&
        offset.addScaledVector(sight, -depth).lengthSq() < 0.58
      )
    );
  }
  return {
    cars,
    set(s: City) {
      parking.clear();
      for (const c of Object.values(s.cells)) {
        if (c.kind !== "road" || c.signal || (c.x + c.z) % 2 !== 0) continue;
        const link = (dx: number, dz: number) =>
          road(s.cells[key(c.x + dx, c.z + dz)]);
        if (link(1, 0) && link(-1, 0) && !link(0, 1))
          parking.set(c, Math.PI / 2);
        else if (link(0, -1) && link(0, 1) && !link(1, 0)) parking.set(c, 0);
      }
      sites = Object.values(s.cells).filter((c) =>
        [
          "main",
          "home",
          "road",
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
      camera.getWorldDirection(sight);
      for (const p of props) p.begin();
      if (enabled)
        for (const c of sites) {
          const x = c.x + 0.5,
            z = c.z + 0.5;
          if (camera.position.distanceTo(point.set(x, 0, z)) > v.detail)
            continue;

          if (c.kind === "road") {
            const angle = parking.get(c);
            if (angle !== undefined)
              parked.put(
                x + (angle ? 0 : 0.325),
                0.108,
                z + (angle ? 0.325 : 0),
                angle,
              );
            continue;
          }
          if (c.kind === "home") {
            if (c.tier === 2)
              offices[Math.abs(c.x + c.z) % 2].put(x, 0.095, z, 0);
            continue;
          }
          if (c.kind === "park") {
            if (clear(x - 0.24, z - 0.12, camera))
              birch.put(
                x - 0.24,
                0.2,
                z - 0.12,
                c.x,
                1 + 0.32 * Math.sin(c.z + c.x),
              );
            if ((c.x + c.z) % 2 === 0 && clear(x + 0.3, z - 0.3, camera))
              (c.x % 3 ? birch : broad).put(
                x + 0.3,
                0.2,
                z - 0.3,
                c.z,
                0.69 + 0.19 * Math.cos(c.x),
              );
            if (c.x % 3 === 0 && c.z % 2 === 0)
              bench.put(x + 0.21, 0.21, z + 0.14, 0);
            continue;
          }
          if (c.kind === "main") {
            if (c.x % 4 === 1 || c.x % 4 === -3)
              poles.put(x, 0.11, z + 0.43, Math.PI);
            if (c.x % 6 === 0 && clear(x, z - 0.48, camera))
              trees.put(x, 0, z - 0.48, c.x);
            if (c.x % 3 !== 0)
              people.put(
                x + 0.34 * Math.sin(h * 42 + c.x),
                0.13,
                z + (c.x % 2 ? 0.39 : -0.39),
                (Math.sign(Math.cos(h * 42 + c.x)) * Math.PI) / 2,
              );
          } else {
            if (
              ["beach", "resort", "temple"].includes(c.kind) &&
              clear(x - 0.4, z - 0.4, camera)
            )
              trees.put(x - 0.4, 0.1, z - 0.4, c.z);
            people.put(x + 0.3, 0.12, z + 0.48, c.x);
          }
        }
      for (const p of props) p.end();
    },
  };
}
