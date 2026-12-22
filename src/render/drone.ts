import * as T from "three";
import { world, view as v, time } from "../config/balance";
export function drone(
  canvas: HTMLCanvasElement,
  camera: T.PerspectiveCamera,
  focus: number[],
  zoom: number,
) {
  let beforePhoto:
    { pitch: number; yaw: number; distance: number; at: T.Vector3 } | undefined;
  const target = new T.Vector3(world.homeX, 0, 0),
    keys = new Set<string>(),
    points = new Map<number, T.Vector2>();
  // Two-finger gesture: pinch always zooms; turning starts only after a clear twist and tilting
  // only when both fingers slide the same way, so a pinch no longer spins or tips the camera.
  let grip = { twist: 0, spread: 0, slide: new Map<number, number>(), turning: false, tilting: false },
    swing = 0,
    drawing = false;
  const regrip = () => (grip = { twist: 0, spread: 0, slide: new Map(), turning: false, tilting: false });
  let yaw = v.yaw,
    pitch = v.pitch,
    distance = zoom * Math.max(1, v.portraitFit / camera.aspect);
  function reset(island = false) {
    target.set(
      island ? world.islandX : focus[0],
      0,
      island ? world.islandZ : focus[1],
    );
    yaw = v.yaw;
    pitch = v.pitch;
    distance = zoom * Math.max(1, v.portraitFit / camera.aspect);
    // Dev only: ?cam=dx,dz,yaw,pitch,distance,height frames a repeatable shot for screenshots.
    const shot = import.meta.env.DEV && new URLSearchParams(location.search).get("cam")?.split(",").map(Number);
    if (shot && shot.length >= 5 && shot.every(Number.isFinite)) {
      target.set(focus[0] + shot[0], shot[5] ?? 0, focus[1] + shot[1]);
      [, , yaw, pitch, distance] = shot;
    }
  }
  function pan(dx: number, dy: number) {
    const k = (distance * v.pan) / canvas.clientHeight;
    target.x -= k * (dx * Math.cos(yaw) + dy * Math.sin(yaw));
    target.z += k * (dx * Math.sin(yaw) - dy * Math.cos(yaw));
  }
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onwheel = (e) => {
    e.preventDefault();
    distance *= Math.exp(e.deltaY * v.wheel);
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
    regrip();
  };
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => {
        points.delete(e.pointerId);
        regrip();
      };
  canvas.onpointermove = (e) => {
    const old = points.get(e.pointerId);
    if (!old) return;
    const next = new T.Vector2(e.clientX, e.clientY),
      dx = next.x - old.x,
      dy = next.y - old.y;
    if (points.size === 2) {
      const other = [...points.values()].find((p) => p !== old)!;
      const a = old.clone().sub(other),
        b = next.clone().sub(other);
      const g = v.gesture;
      grip.slide.set(e.pointerId, (grip.slide.get(e.pointerId) || 0) + dy);
      if (a.length() > 1 && b.length() > 1) {
        const angle = Math.atan2(a.cross(b), a.dot(b)),
          ratio = a.length() / b.length();
        grip.twist += angle;
        grip.spread += Math.log(ratio);
        const slides = [...grip.slide.values()];
        // With a drawing tool in hand one finger draws, so two fingers move the map instead of tilting.
        if (drawing) pan(dx / 2, dy / 2);
        else if (!grip.tilting && !grip.turning && Math.abs(grip.spread) < g.spread && Math.abs(grip.twist) < g.twist / 2 &&
          slides.length === 2 && slides.every((n) => Math.abs(n) > g.lift && n * slides[0] > 0))
          grip.tilting = true;
        if (!grip.tilting && Math.abs(grip.twist) > g.twist) grip.turning = true;
        if (grip.tilting) pitch += (dy * v.turn) / 2;
        else {
          distance *= ratio;
          if (grip.turning) yaw += angle;
        }
      }
    } else if (e.buttons === 1 && e.pointerType === "mouse") {
      yaw -= dx * v.turn;
      pitch += dy * v.turn;
    } else if (!drawing || e.pointerType === "mouse") pan(dx, dy);
    old.copy(next);
  };
  window.addEventListener("keydown", (e) => keys.add(e.code));
  window.onkeyup = (e) => {
    keys.delete(e.code);
  };
  window.onblur = () => {
    keys.clear();
    points.clear();
  };
  const axis = (a: string, b: string) =>
    Number(keys.has(a)) - Number(keys.has(b));
  function update(dt: number) {
    const step = dt / time.second;
    yaw += axis("KeyE", "KeyQ") * step;
    const part = swing * Math.min(1, step * v.gesture.ease);
    yaw += part;
    swing -= part;
    pitch = T.MathUtils.clamp(
      pitch + axis("ArrowUp", "ArrowDown") * step,
      v.minPitch,
      v.maxPitch,
    );
    distance = T.MathUtils.clamp(
      distance * Math.exp(axis("Minus", "Equal") * step),
      v.near,
      v.far,
    );
    pan(
      axis("KeyA", "KeyD") * step * canvas.clientHeight,
      axis("KeyW", "KeyS") * step * canvas.clientHeight,
    );
    target.clampScalar(-world.size / 2, world.size / 2 - 0.001);
    camera.position
      .setFromSphericalCoords(distance, Math.PI / 2 - pitch, yaw)
      .add(target);
    camera.lookAt(target);
    return target;
  }
  return {
    reset,
    update,
    // One tap on the rotate button swings the view an eighth of a turn.
    turn: () => {
      swing += v.gesture.quarter;
    },
    // While a road or zone tool is in hand a single finger draws instead of moving the map.
    hold: (on: boolean) => {
      drawing = on;
    },
    photo: (on: boolean) => {
      if (on) {
        beforePhoto = { pitch, yaw, distance, at: target.clone() };
        target.y = 0.74;
        pitch = v.minPitch;
        distance = 5;
      } else if (beforePhoto) {
        ({ pitch, yaw, distance } = beforePhoto);
        target.copy(beforePhoto.at);
        beforePhoto = undefined;
      }
    },
    focus: (x: number, z: number) => {
      reset();
      target.set(x, 0, z);
      distance = zoom / 2;
    },
  };
}
