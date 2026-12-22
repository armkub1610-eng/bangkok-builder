import * as T from "three";
import { atlasMap } from "./atlas";
// One material for every model. Patterns (roof tiles, windows, curtain walls, leaves) are drawn in
// the shader from facade coordinates and fade to their average colour when they get too small.
export const clock = { value: 0 };
export function kitMaterial() {
  const night = { value: 0 },
    material = new T.MeshStandardMaterial({ map: atlasMap(), roughness: 1, metalness: 1 });
  const uniforms = { uTime: clock, uNight: night };
  const vertex = (s: string) =>
    s
      .replace(
        "#include <common>",
        `#include <common>
        attribute vec3 tone; attribute vec3 tone2; attribute vec4 fx;
        varying vec3 vTone; varying vec3 vTone2; varying vec4 vFx; varying vec2 vF; varying vec3 vObj; varying vec3 vNor; varying float vSeed;
        uniform float uTime;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vTone = tone; vTone2 = tone2; vFx = fx; vF = uv; vObj = position; vNor = normal; vSeed = 0.;
        #ifdef USE_INSTANCING
          vSeed = fract(instanceMatrix[3].x * .137 + instanceMatrix[3].z * .311);
        #endif
        int pat = int(fx.w + .5);
        if (pat == 7) { float s = max(0., position.y - .15) * .05; transformed.x += sin(uTime * 1.3 + position.x * 9. + vSeed * 40.) * s; transformed.z += cos(uTime * 1.1 + position.z * 9. + vSeed * 40.) * s * .7; }
        if (pat == 8) { transformed.z += sin(uTime * 5. - uv.x * 7. + vSeed * 40.) * .014 * uv.x; }
        if (pat == 9) { float a = uTime * .35, c = cos(a), s = sin(a); vec2 q = position.xy - uv; transformed.xy = uv + vec2(c * q.x - s * q.y, s * q.x + c * q.y); }`,
      );
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = vertex(shader.vertexShader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vTone; varying vec3 vTone2; varying vec4 vFx; varying vec2 vF; varying vec3 vObj; varying vec3 vNor; varying float vSeed;
        uniform float uTime; uniform float uNight;
        float h1(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
        float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
        float band(float x, float a, float b) { float f = fract(x), w = max(fwidth(x), 1e-4); float s = smoothstep(a - w * .5, a + w * .5, f) * (1. - smoothstep(b - w * .5, b + w * .5, f)); return mix(s, b - a, clamp(w * 1.6 - .5, 0., 1.)); }
        vec3 roomTone(float h) { return h < .62 ? vec3(1., .72, .36) : h < .85 ? vec3(1., .9, .7) : h < .95 ? vec3(.75, .88, 1.) : vec3(.5, .7, 1.); }`,
      )
      .replace(
        "#include <map_fragment>",
        `vec3 kc = vTone, kg = vec3(0.); float kr = vFx.x, km = vFx.y;
        int pat = int(vFx.w + .5);
        vec2 wall = abs(vNor.y) > .7 ? vObj.xz : vec2(vObj.x + vObj.z, vObj.y);
        float far = clamp(length(fwidth(wall)) * 28., 0., 1.);
        float grime = mix(vn(wall * 23.) * .6 + vn(wall * 7.) * .4, .5, far);
        if (pat == 20) { vec4 t = texture2D(map, vMapUv); kc = t.rgb; kg = t.rgb * vFx.z * (.06 + .3 * uNight); }
        else if (pat == 1) {
          float h = h1(vF + vSeed * 17.);
          kc *= .8 + .45 * h;
          if (fract(h * 7.) < .25) kc = mix(kc, vec3(.62, .58, .5), .55);
          if (h > .55) kg = roomTone(fract(h * 13.)) * uNight * .75;
        }
        else if (pat == 6) { float r = sin(vObj.x * 34. + uTime * 1.4 + sin(vObj.z * 21. + uTime)) * sin(vObj.z * 39. - uTime * 1.1); kc *= .92 + .16 * r; kr = .06 + .05 * r; }
        else if (pat == 5) { kc *= .74 + .5 * mix(vn(vObj.xz * 60.) * .55 + vn(vObj.xz * 11.) * .45, .5, far * .7); }
        else if (pat == 7) { float l = vn(vObj.xy * 58. + vObj.z * 41.) * .6 + vn(vObj.zy * 25.) * .4; kc *= mix(.35 + 1.25 * l, 1., far * .5) * (.62 + .55 * clamp(vNor.y * .6 + .4, 0., 1.)); }
        else if (pat == 2) { float w = fwidth(vF.x * 34.); kc *= 1. - .26 * mix(.5 - .5 * sin(vF.x * 34. * 6.283), .5, clamp(w * 1.5, 0., 1.)); kc *= .9 + .2 * grime; }
        else if (pat == 3) { vec2 t = vF * vec2(30., 24.); t.x += .5 * mod(floor(t.y), 2.); float a = band(t.y, .0, .2), b = band(t.x, .0, .16); kc *= 1. - .34 * a - .16 * b; kc *= .84 + .32 * mix(h1(floor(t)), .5, clamp(fwidth(t.x) * 2., 0., 1.)); }
        else if (pat == 4) { vec2 t = vF * 13.; float e = max(band(t.x, .0, .07), band(t.y, .0, .07)); kc *= 1. - .2 * e; kc *= .9 + .2 * mix(h1(floor(t)), .5, clamp(fwidth(t.x) * 2., 0., 1.)); }
        else if (pat == 15) { float t = vF.y * 34.; kc *= 1. - .35 * band(t, 0., .12); kc *= .82 + .36 * mix(h1(vec2(floor(t), 3.)), .5, far); }
        else if (pat == 16) { vec2 t = vF * vec2(26., 52.); t.x += .5 * mod(floor(t.y), 2.); float e = max(band(t.x, 0., .08), band(t.y, 0., .16)); kc = mix(kc * (.85 + .3 * h1(floor(t))), vec3(.62, .58, .52), e * .6); }
        else if (pat == 17) { kc *= .82 + .36 * mix(vn(vObj.xz * 90.) * .6 + vn(vObj.xz * 5.) * .4, .5, far * .6); }
        else if (pat == 18) { kc *= .66 + .6 * mix(vn(vF * vec2(110., 9.)), .5, far); kc *= 1. - .2 * band(vF.y * 13., 0., .18); }
        else if (pat >= 10 && pat <= 14) {
          vec2 id = floor(vF); float pane = 0., lift = 0.;
          if (pat == 10) pane = band(vF.x, .05, .97) * band(vF.y, .1, .97);
          if (pat == 11) pane = band(vF.y, .3, .82) * band(vF.x, .04, .97);
          if (pat == 12) pane = band(vF.x, .2, .8) * band(vF.y, .26, .8);
          if (pat == 13) { pane = band(vF.x, .07, .95) * band(vF.y, .12, .95); lift = band(vF.y, .12, .4) * band(vF.x, .07, .95); }
          if (pat == 14) pane = band(vF.x, .3, .98) * band(vF.y, .06, 1.);
          float h = h1(id + floor(vSeed * 97.)), hh = mix(h, .5, clamp(max(fwidth(vF.x), fwidth(vF.y)) * 1.3 - .2, 0., 1.));
          vec3 g = vTone2 * (.68 + .5 * hh) * (.9 + .16 * fract(vF.y));
          if (pat == 13) g = mix(g * .72, vTone2 * 1.5 + .1, lift * .55);
          if (fract(hh * 9.) < .18 && pat != 10) g = mix(g, vec3(.7, .66, .58), .45);
          kc = mix(kc * (.86 + .28 * grime), g, pane);
          kr = mix(kr, pat == 13 ? .3 : .13, pane); km = mix(0., pat == 13 ? .2 : .55, pane);
          float lit = step(pat == 10 || pat == 14 ? .66 : .6, h);
          kg = roomTone(fract(h * 31.)) * pane * mix(lit, .38, clamp(fwidth(vF.x) * 1.5 - .4, 0., 1.)) * uNight * .5 * (.55 + .9 * fract(h * 57.)) * (1. - .6 * lift);
        }
        else { kc *= .86 + .28 * grime; if (abs(vNor.y) < .5) kc *= 1. - .1 * mix(vn(vec2(wall.x * 40., wall.y * 3.)), .5, far); }
        if (pat != 20 && pat != 6 && vFx.z > 0.) kg += vTone * vFx.z * uNight;
        // Soft darkening where walls meet the ground.
        if (abs(vNor.y) < .6 && pat != 20) kc *= mix(.72, 1., smoothstep(.09, .26, vObj.y));
        if (pat != 20) kc = pow(max(kc, 0.), vec3(1.22));
        diffuseColor.rgb *= kc;`,
      )
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = kr;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = km;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += kg;");
  };
  // Flags, leaves and wheels cast the shadow of their resting pose, which is close enough.
  return { material, night };
}
