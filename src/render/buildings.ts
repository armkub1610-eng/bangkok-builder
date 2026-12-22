import {streets} from "./streets"
import * as T from "three";
import { type City, type Point, road, key } from "../sim/city";
import { cityRules as r, visual } from "../config/balance";
import { variant } from "./signatures";
import { hasModel, kit } from "./kit";
export function buildings(scene: T.Scene) {
  const detail=streets(scene),models=kit(scene);const geometry = new T.BoxGeometry(),
    material = new T.MeshLambertMaterial();
  const plaster=new T.TextureLoader().load(import.meta.env.BASE_URL+'painted_plaster_wall.webp')
  plaster.colorSpace=T.SRGBColorSpace
  material.map=plaster
  material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= mix(vec3(1.), texture2D(map, vMapUv).rgb, .19);')}
  const cityMesh = new T.InstancedMesh(geometry, material, visual.cubes);
  cityMesh.castShadow=cityMesh.receiveShadow=true;
  const preview = new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.76 }),
    2400,
  );
  cityMesh.count = preview.count = 0;
  scene.add(cityMesh, preview);
  const matrix = new T.Matrix4(),
    color = new T.Color();
  function cube(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: string,
  ) {
    if(cityMesh.count>=cityMesh.instanceMatrix.count)return;
    const i = cityMesh.count++;
    owners[i] = owner;
    original[i] = tint;
    cityMesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
    cityMesh.setColorAt(i, color.set(tint));
  }
  function flush(m: T.InstancedMesh) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }
  const owners: (Point | undefined)[] = [],
    original: string[] = [];
  let highlighted: number[] = [];
  let markKey = "";
  let owner: Point | undefined;
  let stamp = "";
  function update(s: City, flood = false) {
    const cells = Object.values(s.cells),
      hash =
        cells
          .map((c) =>
            [c.x, c.z, c.kind, c.tier, !!c.signal, c.mods?.join()].join(":"),
          )
          .join("|") +
        s.fixed +
        flood +
        s.water;
    if (hash === stamp) return;
    stamp = hash;
    cityMesh.count = 0;detail.clear();models.clear();
    owner = undefined;
    highlighted = [];
    markKey = "";
    const [cx, cz] = r.starts[s.start];
    if (s.start === 1)
      for (let i = 0; i < 7; i++)
        cube(
          cx - 15 + i,
          0.03,
          cz - 15,
          0.87,
          0.06,
          8,
          i % 2 ? "#9eb73c" : "#d6c443",
        );
    if (s.start === 2)
      for (let i = 0; i < 6; i++) {
        cube(cx + i * 2, 0.4, cz + 6, 1, 0.8, 1, "#995934");
        cube(cx + i * 2, 0.9, cz + 6, 1.3, 0.2, 1.3, "#d55a35");
      }
    for (const c of cells) {
      owner = [c.x, c.z];
      const x = c.x + 0.5,
        z = c.z + 0.5;
      const along=[-1,1].some(d=>{
        const other=s.cells[key(c.x+d,c.z)]
        return c.kind==='track'||c.kind==='skystation'?other?.kind==='track'||other?.kind==='skystation':road(other)
      })
 const across=(d:number)=>road(s.cells[key(c.x+(along?0:d),c.z+(along?d:0))])
 const name=c.kind==='home'||c.kind==='shop'?(c.tier?(c.kind==='shop'?'shop':'home'+c.tier):'homeEmpty'):c.kind
 if(hasModel(name)){
  if(c.kind==='flat'){
   // One block fills the whole 2 x 2 lot; every tile of the lot still answers to a tap.
   if(c.lot===key(c.x,c.z))models.place(c.tier?name:'homeEmpty',[c.x,c.z],variant(c.x,c.z),0,1,c.x+1,c.z+1)
   continue
  }
  const rail=(dx:number,dz:number)=>['track','skystation','monorail','subway'].includes(s.cells[key(c.x+dx,c.z+dz)]?.kind??'')
  if(c.kind==='track'){
   // A pier plus one deck arm towards each neighbour, so bends and junctions join up.
   const arms=([[1,0,0],[0,-1,Math.PI/2],[-1,0,Math.PI],[0,1,-Math.PI/2]] as const).filter(([dx,dz])=>rail(dx,dz)).map(a=>a[2] as number)
   if(!arms.length)arms.push(0)
   if(arms.length===1)arms.push(arms[0]+Math.PI)
   models.place('track',[c.x,c.z],0)
   for(const a of arms)models.place('trackarm',[c.x,c.z],0,a,1,undefined,undefined,false)
   continue
  }
  if(c.kind==='skystation'||c.kind==='monorail'){models.place(name,[c.x,c.z],0,!rail(1,0)&&!rail(-1,0)&&(rail(0,1)||rail(0,-1))?Math.PI/2:0);continue}
  // Fronts face a road: the near side first, then left, right and the far side.
  const turn=([[0,1,0],[1,0,Math.PI/2],[-1,0,-Math.PI/2],[0,-1,Math.PI]] as const).find(([dx,dz])=>road(s.cells[key(c.x+dx,c.z+dz)]))?.[2]??0
  const h=(Math.imul(c.x,73856093)^Math.imul(c.z,19349663))>>>0,tower=visual.towers.includes(c.kind)
  const m=models.place(name,[c.x,c.z],tower?h%997:variant(c.x,c.z),turn,tower?.86+(h>>>9)%40/100:1)
  detail.board(name,c.x,c.z,m,variant(c.x,c.z))
  continue
 }
 if(road(c)&&c.kind!=='expressway'){
  const turn=along?0:-Math.PI/2,add=(kind:string)=>models.place(kind,[c.x,c.z],0,turn,1,undefined,undefined,false)
  if(c.mods?.includes('lamp'))add('streetlamp')
  if(c.mods?.includes('cctv'))add('camera')
  if(c.signal)add('signals')
  if(c.mods?.includes('walk')&&!across(-1)&&!across(1)&&(c.x+c.z)%2===0)add('streettree')
  if(c.kind==='main'&&!across(-1)){if(c.x%4===0)add('streetlamp');else if(c.x%4===2||c.x%4===-2)add('verge')}
  // Overhead cables run along the street until they are buried.
  if(s.water&&!c.mods?.includes('buried')&&!across(1)){
   const u=along?c.x:c.z
   add('wires')
   if(u%3===0){add('pole');if(u%9===0)add('transformer')}
  }
 }
 if(detail.draw(c,cube,along,across))continue
 if (road(c)) {
        if (c.mods?.includes("pipe"))
          cube(x, 0.14, z + 0.4, 0.9, 0.09, 0.09, "#45bad4");
        // The weather layer draws the wet road surface.
        if (c.kind === "expressway") {
          // The detail layer adds piers, barriers, lamps and the parking underneath.
          cube(x, 0.62, z, 1, 0.12, 1, "#8c949b");
          continue;
        }
        const horizontal =
          road(s.cells[key(c.x + 1, c.z)]) || road(s.cells[key(c.x - 1, c.z)]);
        cube(x, 0.045, z, 1, 0.09, 1, "#485159");
        // Lane markings, kerbs, pavements, lamps and signals are drawn by the detail layer.
        continue;
      }
    }
    detail.flush();models.flush();flush(cityMesh);
  }
  function mark(points: Point[], bad: boolean, removing = false) {
    models.mark(removing ? points : []);
    const tag = removing ? points.join("|") : "";
    if (tag !== markKey) {
      for (const i of highlighted)
        cityMesh.setColorAt(i, color.set(original[i]));
      highlighted = [];
      markKey = tag;
      if (tag)
        for (let i = 0; i < cityMesh.count; i++) {
          const pos = owners[i];
          if (pos && points.some(([x, z]) => x === pos[0] && z === pos[1])) {
            cityMesh.setColorAt(i, color.set("#ff4631"));
            highlighted.push(i);
          }
        }
      if (cityMesh.instanceColor) cityMesh.instanceColor.needsUpdate = true;
    }
    preview.material.depthTest = !removing;
    preview.material.depthWrite = !removing;
    preview.material.opacity = removing ? 0.53 : 0.76;
    preview.renderOrder = removing ? 10 : 0;
    preview.count = 0;
    for (const [x, z] of points.slice(0, preview.instanceMatrix.count))
      preview.setMatrixAt(
        preview.count++,
        matrix
          .makeScale(0.98, removing ? 0.025 : 0.08, 0.98)
          .setPosition(x + 0.5, 0.17, z + 0.5),
      );
    preview.material.color.set(bad || removing ? "#ff514e" : "#ffdd4d");
    flush(preview);
  }
  return {
    frame(day: number, near: boolean, camera?: T.Camera) {
      detail.frame(day, near);
      models.frame(day, camera, near);
    },
    update,
    mark,
    pick(ray: T.Raycaster) {
      const hit = ray.intersectObject(cityMesh, false)[0],
        model = models.pick(ray);
      if (model && (!hit || model.distance < hit.distance)) return model.tile;
      return hit?.instanceId === undefined ? undefined : owners[hit.instanceId];
    },
  };
}
