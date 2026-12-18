import * as T from "three";
// Heatmap overlay: a coloured tile over every home, red (bad) to green (good).
export function heatView(scene: T.Scene) {
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.7, depthWrite: false }),
    4000,
  );
  mesh.count = 0;
  mesh.frustumCulled = true;
  mesh.renderOrder = 3;
  scene.add(mesh);
  const m = new T.Matrix4(),
    c = new T.Color();
  return {
    set(points: { x: number; z: number; v: number }[] | undefined) {
      mesh.visible = !!points;
      if (!points) return;
      mesh.count = Math.min(points.length, 4000);
      points.slice(0, 4000).forEach((p, i) => {
        mesh.setMatrixAt(i, m.makeScale(1, 0.05, 1).setPosition(p.x + 0.5, 0.2, p.z + 0.5));
        mesh.setColorAt(i, c.setHSL((p.v / 100) * 0.33, 0.85, 0.5));
      });
      mesh.computeBoundingSphere();mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}
