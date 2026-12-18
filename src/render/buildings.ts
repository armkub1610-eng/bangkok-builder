import {streets} from "./streets"
import * as T from "three";
import { type City, type Point, road, key } from "../sim/city";
import { cityRules as r } from "../config/balance";
export function buildings(scene: T.Scene) {
  const detail=streets(scene);const geometry = new T.BoxGeometry(),
    material = new T.MeshLambertMaterial();
  const plaster=new T.TextureLoader().load(import.meta.env.BASE_URL+'painted_plaster_wall.webp')
  plaster.colorSpace=T.SRGBColorSpace
  material.map=plaster
  material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','diffuseColor.rgb *= mix(vec3(1.), texture2D(map, vMapUv).rgb, .19);')}
  const cityMesh = new T.InstancedMesh(geometry, material, 30000);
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
    cityMesh.count = 0;detail.clear();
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
 if(detail.draw(c,cube,along,across))continue
 if (road(c)) {
        if (c.mods?.includes("walk")&&!across(-1))
          cube(x, 0.13, z - 0.4, 1, 0.12, 0.18, "#e5dabe");
        if (c.mods?.includes("pipe"))
          cube(x, 0.14, z + 0.4, 0.9, 0.09, 0.09, "#45bad4");
        if (c.mods?.includes("lamp") || c.mods?.includes("cctv")) {
          cube(x - 0.35, 0.65, z - 0.3, 0.05, 1.3, 0.05, "#364754");
          cube(
            x - 0.35,
            1.31,
            z - 0.3,
            0.24,
            0.15,
            0.17,
            c.mods.includes("lamp") ? "#ffdd59" : "#acdefb",
          );
        }
        if (s.water && !c.mods?.includes("buried") && c.x % 3 === 0)
          cube(x + 0.38, 0.72, z + 0.38, 0.055, 1.44, 0.055, "#765a41");
        if (
          s.water &&
          !c.mods?.includes("buried") &&
          road(s.cells[key(c.x + 1, c.z)])
        )
          for(const dy of [0,.065,.1])cube(x+.88,1.42-dy,z+.38,1,.014,.016,"#253340");
        // The weather layer draws the wet road surface.
        if (c.kind === "expressway") {
          cube(x, 0.62, z, 1, 0.12, 0.92, "#8c949b");
          cube(x, 0.7, z - 0.44, 1, 0.1, 0.04, "#f0f0f0");
          cube(x, 0.7, z + 0.44, 1, 0.1, 0.04, "#f0f0f0");
          cube(x, 0.3, z, 0.18, 0.6, 0.18, "#6f777d");
          continue;
        }
        const horizontal =
          road(s.cells[key(c.x + 1, c.z)]) || road(s.cells[key(c.x - 1, c.z)]);
        cube(x, 0.045, z, 1, 0.09, 1, "#485159");
        if (c.kind !== "soi")
          cube(
            x,
            0.096,
            z,
            horizontal ? 0.58 : 0.055,
            0.012,
            horizontal ? 0.055 : 0.58,
            "#ffdf85",
          );
        if (c.kind === "main")
          for (const sign of [-1, 1]) if(!across(sign))
            cube(x, 0.098, z + sign * 0.39, 1, 0.02, 0.055, "#ffffff");
        if (c.signal || (s.fixed && c.x === cx && c.z === cz)) {
          cube(x + 0.32, 0.51, z + 0.32, 0.07, 1, 0.07, "#293843");
          cube(
            x + 0.32,
            1.06,
            z + 0.32,
            0.23,
            0.26,
            0.23,
            c.signal ? "#ff3924" : "#fff094",
          );
        }
        continue;
      }
      if (c.kind === "flat") {
        if (c.lot === key(c.x, c.z)) {
          cube(x + 0.5, 0.07, z + 0.5, 1.95, 0.14, 1.95, "#80be8c");
          if (c.tier) {
            cube(x + 0.5, 1.6, z + 0.5, 1.7, 3, 1.65, "#c9d6e0");
            cube(x + 0.5, 3.18, z + 0.5, 1.8, 0.1, 1.75, "#7d8b96");
            cube(x + 0.2, 3.4, z + 0.3, 0.4, 0.35, 0.4, "#c8ccd0");
            cube(x + 0.5, 3.3, z + 0.9, 0.5, 0.2, 0.5, "#5f6b75");
            for (let f = 0; f < 5; f++)
              cube(
                x + 0.5,
                0.4 + f * 0.6,
                z + 1.34,
                1.5,
                0.26,
                0.08,
                "#35617a",
              );
          }
        }
        continue;
      }
      if (c.kind === "park" || c.kind === "pond") {
        cube(x, 0.1, z, 1, 0.2, 1, c.kind === "park" ? "#75bc4a" : "#56bed4");
        if(c.kind==='park'){
          cube(x,.212,z+.29,1,.015,.18,"#c5b594")
          
        }
        continue;
      }
      if (c.kind === "tree") {
        cube(x, 0.06, z, 1, 0.12, 1, "#7cc255");
        for (const [dx, dz, s] of [[-0.24, -0.2, 1], [0.26, 0.12, 0.8], [-0.1, 0.3, 0.65]]) {
          cube(x + dx, 0.2 + 0.14 * s, z + dz, 0.07 * s, 0.28 * s, 0.07 * s, "#6b4a2b");
          cube(x + dx, 0.5 + 0.2 * s, z + dz, 0.42 * s, 0.38 * s, 0.42 * s, "#2f9a4a");
          cube(x + dx, 0.74 + 0.2 * s, z + dz, 0.26 * s, 0.2 * s, 0.26 * s, "#47b95e");
        }
        continue;
      }
      if (c.kind === "pier") {
        cube(x, 0.08, z, 0.96, 0.16, 0.96, "#9a7a52");
        cube(x - 0.3, 0.4, z - 0.3, 0.06, 0.6, 0.06, "#5b4630");
        cube(x + 0.3, 0.4, z - 0.3, 0.06, 0.6, 0.06, "#5b4630");
        cube(x, 0.74, z - 0.2, 0.9, 0.06, 0.6, "#2f7fa5");
        cube(x, 0.22, z + 0.22, 0.7, 0.14, 0.22, "#e8e2cf");
        continue;
      }
      if (c.kind === "win" || c.kind === "busstop") {
        const bus = c.kind === "busstop";
        cube(x, 0.05, z, 0.96, 0.1, 0.96, "#c9c3b4");
        cube(x - 0.38, 0.55, z - 0.25, 0.05, 1, 0.05, "#364754");
        cube(x + 0.38, 0.55, z - 0.25, 0.05, 1, 0.05, "#364754");
        cube(x, 1.08, z - 0.2, 0.96, 0.08, 0.6, bus ? "#d9362b" : "#ff9a1f");
        if (bus) cube(x, 0.32, z - 0.3, 0.8, 0.1, 0.14, "#f3ecd6");
        else {
          cube(x - 0.15, 0.24, z + 0.15, 0.5, 0.22, 0.16, "#2b2b2b");
          cube(x + 0.2, 0.24, z + 0.15, 0.4, 0.22, 0.16, "#ff9a1f");
        }
        continue;
      }
      const home = c.kind === "home",
        shop = c.kind === "shop";
      cube(
        x,
        0.055,
        z,
        0.98,
        0.11,
        0.98,
        c.tier ? "#b3aa98" : home ? "#58d987" : shop ? "#45b8f2" : "#ffeeae",
      );
      if (!c.tier && (home || shop)) continue;
      // Each residential tier and the shop has its own silhouette (roof shape, height and
      // colour) so they can be told apart even when seen from far away.
      if (home && c.tier === 1) {
        cube(x, 0.36, z, 0.6, 0.5, 0.58, "#a9784a");
        for (const [dz, up, w] of [[0.8, 0.64, 0.8], [0.56, 0.72, 0.8], [0.3, 0.8, 0.8], [0.1, 0.88, 0.8]])
          cube(x, up, z, w, 0.1, dz, "#d9642e");
        cube(x, 0.3, z + 0.3, 0.14, 0.26, 0.03, "#4a3322");
        cube(x - 0.2, 0.42, z + 0.3, 0.12, 0.12, 0.03, "#f7e2a0");
        cube(x + 0.2, 0.42, z + 0.3, 0.12, 0.12, 0.03, "#f7e2a0");
        continue;
      }
      if (home && c.tier === 2) {
        // Keep the selectable core inside both dressed facades and at distant LOD.
        cube(x, .58,z,.65,.96,.62,"#baa69b");
        cube(x,1.07,z,.69,.055,.66,"#818b90");
        for(const f of [.39,.78])cube(x,f,z+.315,.49,.17,.012,"#476477");
        continue;
      }
      if (home && c.tier === 3) {
        cube(x, 0.9, z, 0.92, 1.5, 0.8, ["#d2b18b","#e6dccc","#adb8b1","#c09882"][Math.abs(c.x)%4]);
        cube(x, 1.68, z, 0.98, 0.08, 0.86, "#9a6a52");
        cube(x - 0.28, 1.84, z - 0.1, 0.22, 0.24, 0.22, "#c8ccd0");
        cube(x, 0.3, z + 0.4, 0.74, 0.34, 0.03, "#1f3b4d");
        for (let i = 0; i < 5; i++)
          cube(x - 0.4 + i * 0.2, 0.5, z + 0.52, 0.2, 0.07, 0.3, i % 2 ? "#ffffff" : "#d9362b");
        cube(x, 0.68, z + 0.46, 0.7, 0.13, 0.05, "#2f6fb5");
        for (const f of [0.98, 1.42])
          for (const sx of [-0.25, 0, 0.25]) cube(x + sx, f, z + 0.41, 0.16, 0.2, 0.03, "#34576a");
        continue;
      }
      if (shop) {
        cube(x, 0.36, z, 0.9, 0.5, 0.78, "#b2e3f6");
        cube(x, 0.66, z, 0.98, 0.07, 0.86, "#157f9c");
        cube(x, 0.28, z + 0.4, 0.7, 0.3, 0.03, "#1f3b4d");
        for(const [i,col] of ['#007a75','#ffb740','#fff7c4'].entries())cube(x,.57+i*.028,z+.48,.98,.028,.1,col)
        cube(x + 0.3, 0.9, z + 0.3, 0.3, 0.26, 0.05, "#ffc638");
        cube(x + 0.3, 0.72, z + 0.3, 0.04, 0.12, 0.04, "#364754");
        continue;
      }
      const h = home ? 0.52 * c.tier : shop ? 0.77 : 1.32;
      cube(
        x,
        h / 2 + 0.11,
        z,
        0.78,
        h,
        0.76,
        home ? "#ffdfb9" : shop ? "#b2e3f6" : "#fcf4d7",
      );
      cube(
        x,
        h + 0.17,
        z,
        0.87,
        0.14,
        0.85,
        home
          ? ["", "#a64c2c", "#e57142", "#ab4240"][c.tier]
          : shop
            ? "#157f9c"
            : ["school", "secondary", "university"].includes(c.kind)
              ? "#f6ab38"
              : ["plant", "pump", "sewage", "solar", "gas"].includes(c.kind)
                ? "#287e99"
                : [
                      "bin",
                      "transfer",
                      "dump",
                      "truck",
                      "recycle",
                      "burn",
                    ].includes(c.kind)
                  ? "#587b4a"
                  : ["market", "rowhouse", "socialflat", "parking"].includes(c.kind)
                    ? "#7a4fb5"
                    : ["hostel", "hotel", "luxury", "temple", "floating", "tower"].includes(c.kind)
                      ? "#d4a017"
                      : ["youth", "justicehub", "court", "crimecourt", "probation", "prison", "jobcenter"].includes(c.kind)
                        ? "#5b6b8c"
                        : ["farm", "orchid", "shrimp", "mill", "factory", "textile", "carplant", "techoffice", "warehouse", "riverport", "railyard", "deepport", "cargo"].includes(c.kind)
                          ? "#c9a227"
                          : ["track", "seawall", "skystation", "monorail", "subway", "airport", "marina", "ferry", "bridge", "busstation"].includes(c.kind)
                            ? "#2f8fbf"
                            : c.kind === "beach"
                              ? "#e8d8a0"
                              : ["mangrove", "beachshop", "bungalow", "resort", "poolvilla"].includes(c.kind)
                                ? "#e58aa6"
                                : ["streetfood", "weekend", "backpack", "boxing", "themepark", "conference"].includes(c.kind)
                                  ? "#d9772b"
                    : c.kind === "police"
                      ? "#34428c"
                    : "#e04241",
      );
      for (let floor = 0; floor < Math.max(1, c.tier); floor++)
        cube(x, 0.38 + floor * 0.5, z + 0.39, 0.56, 0.21, 0.04, "#34576a");
      if (shop || c.tier === 3)
        cube(x, 0.54, z + 0.5, 0.84, 0.09, 0.29, "#ffc638");
      if (c.kind === "clinic") {
        cube(x, 1.6, z, 0.55, 0.05, 0.17, "white");
        cube(x, 1.6, z, 0.17, 0.05, 0.55, "white");
      }
    }
    detail.flush();flush(cityMesh);
  }
  function mark(points: Point[], bad: boolean, removing = false) {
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
    frame:detail.frame,update,
    mark,
    pick(ray: T.Raycaster) {
      const hit = ray.intersectObject(cityMesh, false)[0];
      return hit?.instanceId === undefined ? undefined : owners[hit.instanceId];
    },
  };
}
