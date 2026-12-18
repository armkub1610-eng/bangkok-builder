import * as T from "three";
import { visual } from "../config/balance";
export function surfaces(scene: T.Scene) {
  const loader = new T.TextureLoader();
  function texture(id: string) {
    const t = loader.load(import.meta.env.BASE_URL + id + ".webp");
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  const box = new T.BoxGeometry();
  function layer(
    options: T.MeshStandardMaterialParameters,
    cap = visual.roadCap,
  ) {
    const mesh = new T.InstancedMesh(
      box,
      new T.MeshStandardMaterial(options),
      cap,
    );
    mesh.receiveShadow = true;
    mesh.count = 0;
    scene.add(mesh);
    return mesh;
  }
  const road = layer({
    map: texture("aerial_asphalt_01"),
    color: 0x999999,
    roughness: 0.89,
  });
  const grass = layer({ map: texture("grass_path_2"), color: 0x95c979 });
  const glass = layer(
    { color: 0x668ca0, roughness: 0.17, metalness: 0.66 },
    visual.windows,
  );
  const ripple = new Uint8Array(128 * 128);
  for (let i = 0; i < ripple.length; i++)
    ripple[i] =
      128 +
      54 *
        Math.sin(
          ((i % 128) * Math.PI) / 16 +
            Math.sin((Math.floor(i / 128) * Math.PI) / 8),
        ) +
      44 * Math.cos((Math.floor(i / 128) * Math.PI) / 4);
  const ripples = new T.DataTexture(ripple, 128, 128, T.RedFormat);
  ripples.wrapS = ripples.wrapT = T.RepeatWrapping;
  ripples.magFilter = T.LinearFilter;
  ripples.needsUpdate = true;
  const water = layer({
    color: 0x327b76,
    roughness: 0.12,
    metalness: 0.42,
    bumpMap: ripples,
    bumpScale: 0.012,
  });
  const frame = layer({ color: 0xc6bda8, roughness: 0.65 }, visual.windows);
  const all = [road, grass, glass, water, frame];
  const m = new T.Matrix4();
  function put(
    mesh: typeof road,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (mesh.count < mesh.instanceMatrix.count)
      mesh.setMatrixAt(mesh.count++, m.makeScale(w, h, d).setPosition(x, y, z));
  }
  return {
    clear() {
      for (const o of all) o.count = 0;
    },
    flush() {
      for (const o of all) {
        o.instanceMatrix.needsUpdate = true;
        o.computeBoundingSphere();
      }
    },
    asphalt(x: number, z: number) {
      put(road, x, 0.09, z, 1, 0.005, 1);
    },
    garden(x: number, z: number, pond: boolean) {
      put(pond ? water : grass, x, 0.201, z, 1, 0.009, 1);
    },
    floor(x: number, y: number, z: number, w: number) {
      put(glass, x, y, z, w + 0.006, 0.268, 0.728);
      for (let j = -2; j <= 2; j++)
        put(frame, x + (j * w) / 5, y, z + 0.369, 0.012, 0.272, 0.016);
      for (let j = -1; j <= 1; j++)
        put(frame, x, y, z + j * 0.19, w + 0.022, 0.27, 0.012);
    },
    storefront(x: number, z: number) {
      put(glass, x, 0.32, z + 0.419, 0.83, 0.37, 0.015);
      for (let i = -2; i <= 2; i++)
        put(frame, x + i * 0.2, 0.325, z + 0.438, 0.018, 0.37, 0.02);
      put(frame, x, 0.52, z + 0.43, 0.9, 0.035, 0.055);
    },
  };
}
