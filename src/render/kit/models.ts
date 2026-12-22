import type { Kit } from "./builder";
import * as civic from "./civic";
import * as homes from "./homes";
import * as tourism from "./tourism";
import * as towers from "./towers";
import * as transport from "./transport";
import * as works from "./works";
// Every model by building kind, with how many different versions it has.
type Draw = (k: Kit) => void;
export const models: Record<string, { draw: Draw; variants: number }> = {};
const versions: Record<string, number> = { tower: 8 };
const three = ["home1", "home2", "home3", "shop", "flat", "rowhouse", "socialflat", "hostel", "mallsmall", "mallmid", "parking", "luxury", "hotel", "techoffice", "park", "tree", "beach"];
const add = (name: string, draw: Draw) => (models[name] = { draw, variants: versions[name] ?? (three.includes(name) ? 3 : 1) });
const { trees, tuk, ...leisure } = tourism;
const { garbage, mains, ...industry } = works;
const { win, busstop, depot, busstation, track, trackarm, skystation, monorail, subway, pier, ferry, bridge, streetlamp, signals, camera, streettree, pole, transformer, wires, verge } = transport;
for (const set of [homes, towers, civic, industry, leisure, { tree: trees, truck: garbage, water: mains }, { win, busstop, depot, busstation, track, trackarm, skystation, monorail, subway, pier, ferry, bridge, streetlamp, signals, camera, streettree, pole, transformer, wires, verge }])
  for (const [name, draw] of Object.entries(set)) add(name, draw as Draw);
// Vehicles for the traffic, rail and river layers.
export const fleet: Record<string, Draw> = {
  taxiY: transport.vTaxiY,
  taxiP: transport.vTaxiP,
  moto: transport.vMoto,
  bus: transport.vBus,
  truck: transport.vTruck,
  ...Object.fromEntries(["#e7e5df", "#25292d", "#9aa0a4", "#7d1f22", "#2b4a73"].map((c, i) => ["car" + i, transport.vCar(c, i === 2 ? "pickup" : "car")])),
  ...Object.fromEntries(["#c8553d", "#e8e4da", "#3f6f95", "#d9b24a"].map((c, i) => ["walker" + i, transport.walker(c, i === 3)])),
  tuk: (k) => transport.vTuk(k, tuk),
  express: transport.bExpress,
  ...Object.fromEntries(["#2f8fd0", "#3aa655", "#e0a21a", "#b0439a"].map((c, i) => ["train" + i, transport.vTrain(c)])),
  ...Object.fromEntries(["#c9402c", "#1f8f6e", "#e2b02f"].map((c, i) => ["long" + i, transport.bLong(c)])),
};
