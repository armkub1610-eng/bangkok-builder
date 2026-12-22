import { environment } from "./render/environment";
import * as T from "three";
import { view, time, cityRules as r } from "./config/balance";
import { timeOfDay } from "./sim/model";
import { visual as v } from "./config/balance";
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
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.outputColorSpace = T.SRGBColorSpace;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(view.fov, 1, 0.06, 1800);
  const sky = new T.Color(),
    fog = new T.FogExp2(0, 0.0022);
  const illuminate = environment(scene);
  scene.background = sky;
  scene.fog = fog;
  const ambient = new T.HemisphereLight(0xfffbee, 0x9fb4bf),
    sun = new T.DirectionalLight(0xffebbc);
  scene.add(ambient, sun, sun.target);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(v.shadow);
  const span = v.shadowRange;
  Object.assign(sun.shadow.camera, {
    left: -span,
    right: span,
    top: span,
    bottom: -span,
    near: 1,
    far: 180,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.025;
  sun.shadow.bias = -0.00025;
  makeMap(scene, focus[2]);
  const glow = new T.PointLight(0xffb735, 0, 24);
  glow.position.set(16, 5, 1);
  scene.add(glow);
  const dome = new T.Mesh(
    new T.SphereGeometry(1200, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        panorama: { value: null as T.Texture | null },
        cloudMix: { value: 0 },
        horizon: { value: sky },
        zenith: { value: new T.Color() },
      },
      vertexShader:
        "varying vec3 dir; varying float altitude; void main(){dir=position;altitude=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform vec3 horizon,zenith;uniform sampler2D panorama;uniform float cloudMix;varying vec3 dir; varying float altitude;
 void main(){gl_FragColor=vec4(mix(horizon,zenith,smoothstep(0.,.55,altitude)),1.);
 vec3 d=normalize(dir);
 vec2 uv=vec2(atan(d.z,d.x)*.15915494+.5,asin(d.y)*.31830989+.5);
 vec3 clouds=texture2D(panorama,uv).rgb;
 gl_FragColor.rgb=mix(gl_FragColor.rgb,clouds/(clouds+vec3(.52)),cloudMix*smoothstep(.005,.13,altitude));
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
    prev = 0,
    frames = 0,
    measuredAt = 0;

  function resize(q: number) {
    quality = q;
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    const shadowSize = q === 2 ? v.shadow * 2 : v.shadow;
    if (sun.shadow.mapSize.x !== shadowSize) {
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
      sun.shadow.mapSize.setScalar(shadowSize);
    }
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
    controls.photo,
    controls.turn,
    controls.hold,
  );
  controls.reset();
  const hazeTint = new T.Color("#e8eef2");
  const night = new T.Color("#484778"),
    day = new T.Color("#abe0f5"),
    sunset = new T.Color("#ffab77");
  let bloom: ((night: number) => void) | undefined,
    loading = false;
  const floatBuffers = renderer.extensions.has("EXT_color_buffer_float");
  renderer.setAnimationLoop((now) => {
    const dt = now - prev;
    if (ui.saving() && dt < time.second / view.batteryFps - 1) return;
    prev = now;
    frames++;
    if (now - measuredAt >= time.second) {
      const fps = document.getElementById("fps");
      if (fps)
        fps.textContent =
          Math.round((frames * time.second) / (now - measuredAt)) +
          " " +
          th.fps;
      frames = 0;
      measuredAt = now;
    }
    hour = ui.update();
    const target = controls.update(Math.min(dt, 100));
    hour = timeOfDay({ hour, vhour: hour });
    const phase = (hour / time.day) * Math.PI * 2,
      alt = -Math.cos(phase);
    const light = T.MathUtils.smoothstep(alt, -0.55, 0.55),
      warm = Math.exp(-alt * alt * 14);
    sky
      .copy(night)
      .lerp(day, light)
      .lerp(sunset, warm * 0.84);
    illuminate(hour, light, warm, quality > 0 && !ui.saving(), ui.weather.wet);
    ui.sound(camera.position.distanceTo(target));
    ui.detail(
      light,
      quality > 0 && camera.position.distanceTo(target) < v.detail,
      camera,
    );
    ui.weather.frame(target, hour, light, ui.saving() ? 0 : quality);
    const haze = ui.weather.haze,
      rain = ui.weather.wet;
    // Aerial haze: far towers fade towards the horizon colour. The density eases off as the
    // drone climbs so the whole-city view stays readable.
    const reach = Math.min(1, v.haze.near / Math.max(1, camera.position.distanceTo(target)));
    fog.density =
      (haze ? v.haze.smog : rain ? v.haze.wet : v.haze.clear + v.haze.dusk * warm) * reach;
    if (haze || rain) sky.lerp(new T.Color(haze ? "#c6aa8b" : "#7d92a6"), 0.55);
    sun.target.position.copy(target);
    sun.castShadow = !ui.saving() && quality > 0 && light > 0.1 && !rain;
    fog.color.copy(sky).lerp(hazeTint, v.haze.tint * light);
    ambient.intensity = 1.12 + light * 0.62;
    ambient.color.copy(night).lerp(day, 0.38 + 0.62 * light);
    sun.intensity = 0.3 + light * 2.45;
    sun.position
      .set(Math.sin(phase), Math.max(0.16, alt), -0.42)
      .normalize()
      .multiplyScalar(85)
      .add(target);
    if (rain) sun.intensity *= 0.32;
    sun.color.set("#fff0cd").lerp(sunset, warm);
    glow.intensity = (1 - light) * 130;
    dome.position.copy(camera.position);
    dome.material.uniforms.panorama.value = scene.environment;
    dome.material.uniforms.cloudMix.value =
      scene.environment && quality > 0 && !ui.saving() ? light * 0.88 : 0;
    dome.material.uniforms.zenith.value
      .set("#101633")
      .lerp(new T.Color("#499bed"), light)
      .lerp(new T.Color("#9264ac"), warm * 0.8);
    const useEffects = quality === 2 && !ui.saving() && floatBuffers;
    if (useEffects && !loading) {
      loading = true;
      void import("./render/bloom")
        .then((m) => {
          bloom = m.bloom(renderer, scene, camera);
        })
        .catch(() => {
          loading = false;
        });
    }
    if (useEffects && bloom) bloom(1 - light);
    else renderer.render(scene, camera);
  });
}
