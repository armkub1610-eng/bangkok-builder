import type { WebGLRenderer, Scene, Camera } from "three";
import { Vector2 } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/examples/jsm/postprocessing/SSAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { visual } from "../config/balance";
export function bloom(renderer: WebGLRenderer, scene: Scene, camera: Camera) {
  const composer = new EffectComposer(renderer),
    size = new Vector2();
  const glow = new UnrealBloomPass(size, 0.45, 0.38, 0.65);
  composer.addPass(new RenderPass(scene, camera));
  const contact = new SSAOPass(scene, camera, 1, 1, 12);
  contact.kernelRadius = 0.22;
  contact.minDistance = 0.001;
  contact.maxDistance = 0.18;
  composer.addPass(contact);
  composer.addPass(glow);
  composer.addPass(new OutputPass());
  const last = new Vector2();
  return (night: number) => {
    renderer.getDrawingBufferSize(size);
    if (!size.equals(last)) {
      last.copy(size);
      composer.setPixelRatio(1);
      composer.setSize(size.x, size.y);
    }
    glow.enabled = night > 0.05;
    glow.strength = night * visual.glow;
    composer.render();
  };
}
