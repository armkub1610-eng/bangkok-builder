import * as T from "three";
import { view, time, cityRules as r } from "./config/balance";
import { th } from "./i18n/th";
import { makeMap } from "./render/map";
import { drone } from "./render/drone";
import { launch, hud } from "./ui/hud";
document.title = th.title;
const canvas = document.querySelector("canvas")!;
if (!canvas.getContext("webgl2", { antialias: true }))
  document.body.textContent = th.error;
else launch(start);
function start(city: import("./sim/city").City) {
  const focus = r.starts[city.start];
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(view.fov, 1, 0.06, 1800);
  const sky = new T.Color(),
    fog = new T.FogExp2(0, 0.0022);
  scene.background = sky;
  scene.fog = fog;
  const ambient = new T.HemisphereLight(0xfffbee, 0x9fb4bf),
    sun = new T.DirectionalLight(0xffebbc);
  scene.add(ambient, sun);
  makeMap(scene, focus[2]);
  const glow = new T.PointLight(0xffb735, 0, 24);
  glow.position.set(16, 5, 1);
  scene.add(glow);
  const dome = new T.Mesh(
    new T.SphereGeometry(1200, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { horizon: { value: sky }, zenith: { value: new T.Color() } },
      vertexShader:
        "varying float altitude; void main(){altitude=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform vec3 horizon,zenith; varying float altitude;
 void main(){gl_FragColor=vec4(mix(horizon,zenith,smoothstep(0.,.55,altitude)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(dome);
  const controls = drone(canvas, camera, focus, r.zoom);
  const worker = new Worker(new URL("./sim/clock.ts", import.meta.url), {
    type: "module",
  });
  let hour = time.start,
    quality = 1,
    prev = 0;

  function resize(q: number) {
    quality = q;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, view.ratios[q]));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  }
  window.onresize = () => resize(quality);
  const ui = hud(
    worker,
    controls.reset,
    resize,
    scene,
    camera,
    canvas,
    city,
    controls.focus,
  );
  controls.reset();
  const night = new T.Color("#484778"),
    day = new T.Color("#abe0f5"),
    sunset = new T.Color("#ffab77");
  renderer.setAnimationLoop((now) => {
    const dt = now - prev;
    if (ui.saving() && dt < time.second / view.batteryFps - 1) return;
    prev = now;
    hour = ui.update();
    controls.update(Math.min(dt, 100));
    const phase = (hour / time.day) * Math.PI * 2,
      alt = -Math.cos(phase);
    const light = T.MathUtils.smoothstep(alt, -0.55, 0.55),
      warm = Math.exp(-alt * alt * 14);
    sky
      .copy(night)
      .lerp(day, light)
      .lerp(sunset, warm * 0.76);
    fog.color.copy(sky);
    ambient.intensity = 1.1 + light * 0.85;
    ambient.color.copy(night).lerp(day, 0.38 + 0.62 * light);
    sun.intensity = 0.3 + light * 1.65;
    sun.position.set(Math.sin(phase), Math.max(0.25, alt), 0.42);
    sun.color.set("#fff0cd").lerp(sunset, warm);
    glow.intensity = (1 - light) * 130;
    dome.position.copy(camera.position);
    dome.material.uniforms.zenith.value
      .set("#101633")
      .lerp(new T.Color("#499bed"), light);
    renderer.render(scene, camera);
  });
}
