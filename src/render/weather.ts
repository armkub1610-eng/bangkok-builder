import * as T from "three";
import { road, type City } from "../sim/city";
import { active } from "../sim/events";
import { state } from "../sim/services";
import { visual as v } from "../config/balance";

export function weather(scene: T.Scene) {
  const rainGeo = new T.BufferGeometry(),
    drops = new Float32Array(v.drops * 6);
  for (let i = 0; i < drops.length; i += 6) {
    const x = (Math.random() - 0.5) * v.span,
      y = Math.random() * v.span,
      z = (Math.random() - 0.5) * v.span;
    drops.set([x, y, z, x + 0.08, y - 0.62, z], i);
  }
  rainGeo.setAttribute("position", new T.BufferAttribute(drops, 3));
  const rain = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({
      color: 0xcdeaff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const film = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({
      color: 0x394f58,
      metalness:.5,roughness:.19,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
    v.roadCap,
  );
  const glowMap = document.createElement("canvas");
  glowMap.width = glowMap.height = 64;
  const ctx = glowMap.getContext("2d")!,
    grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.15, "#ffda98af");
  grad.addColorStop(1, "#fa803200");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const halos = new T.Points(
    new T.BufferGeometry(),
    new T.PointsMaterial({
      map: new T.CanvasTexture(glowMap),
      size: 2.4,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const shines = new T.InstancedMesh(
    film.geometry,
    new T.MeshBasicMaterial({
      map: halos.material.map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    v.roadCap,
  );
  scene.add(rain, film, halos, shines);
  let wet = false,
    haze = false,
    flood = false,
    stamp = "";
  film.count = shines.count = 0;
  halos.visible = false;
  rain.visible = false;
  function set(s: City, ponding: boolean) {
    const events = active(s),
      storm = events.find((e) => e.kind === "flood");
    wet = !!storm || state(s).storm;
    flood = ponding || (!!storm && !storm.prepared);
    haze = events.some((e) => e.kind === "haze");
    const roads = Object.values(s.cells).filter(road);
    const hash =
      String(flood) +
      roads
        .map((c) => [c.x, c.z, c.mods?.includes("lamp"), c.signal].join(":"))
        .join("|");
    if (stamp === hash) return;
    stamp = hash;
    const lights = [12.2, 2, -7, 12.2, 2, 0, 12.2, 2, 7],
      m = new T.Matrix4();
    film.count = shines.count = 0;
    for (const c of roads) {
      const x = c.x + 0.5,
        z = c.z + 0.5;
      film.setMatrixAt(
        film.count++,
        m.makeTranslation(x, flood ? 0.24 : 0.119, z),
      );
      if (c.mods?.includes("lamp") || c.signal) {
        lights.push(x + (c.signal ? .32 : -.35), c.signal ? 1.06 : 1.31, z + (c.signal ? .32 : -.3));
        shines.setMatrixAt(
          shines.count++,
          m
            .makeScale(v.night.poolSize, 1, v.night.poolSize * 1.3)
            .setPosition(x, flood ? 0.25 : 0.125, z + 0.23),
        );
      }
    }
    for (const mesh of [film, shines]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
    halos.geometry.dispose();
    halos.geometry = new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(lights, 3),
    );
  }
  return {
    set,
    get wet() {
      return wet;
    },
    get haze() {
      return haze;
    },
    frame(target: T.Vector3, h: number, day: number, q: number) {
      rain.visible = wet && q > 0;
      film.visible = wet;
      // Lamps throw a warm pool on dry roads at night and a brighter streak when wet.
      shines.visible = q > 0 && (wet || day < 0.9);
      film.material.opacity = flood ? 0.72 : 0.29;
      shines.material.opacity = wet ? 0.75 - day * 0.5 : (1 - day) * v.night.pool;
      halos.visible = day < 0.98;
      halos.material.opacity = 1 - day;
      if (rain.visible) {
        rain.position.set(target.x, 0, target.z);
        for (let i = 1; i < drops.length; i += 6) {
          const y = (v.span + ((i * 17.21 - h * v.fall) % v.span)) % v.span;
          drops[i] = y;
          drops[i + 3] = y - 0.62;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}
