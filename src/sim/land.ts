import { world as w, view } from "../config/balance";
const { sin, cos, abs, hypot } = Math;
export const river = (z: number) =>
  w.river[0] * sin(z / w.river[1]) + w.river[2] * sin(z / w.river[3]);
export const canal = (x: number) => {
  const [center, amplitude, period] = x < 0 ? w.west : w.east;
  return center + amplitude * sin(x / period);
};
export const coast = (x: number) =>
  w.coast + w.shore[0] * cos(x / w.shore[1]) + w.shore[2] * sin(x / w.shore[3]);
export const island = (x: number, z: number) =>
  hypot(
    (x - w.islandX) / w.islandRadius[0],
    (z - w.islandZ) / w.islandRadius[1],
  );
export function district(x: number, z: number) {
  const half = w.size / 2;
  if (x < -half || z < -half || x >= half || z >= half) return -1;
  return (
    Math.floor((x + half) / w.district) +
    (w.size / w.district) * Math.floor((z + half) / w.district)
  );
}
export function terrain(x: number, z: number) {
  if (island(x, z) < 1) return "island";
  if (z > coast(x)) return "sea";
  if (abs(x - river(z)) < w.riverWidth / 2) return "river";
  if (
    x !== 0 &&
    Math.sign(x) * (x - river(z)) >= -1 &&
    abs(z - canal(x)) < w.canalWidth / 2
  )
    return "canal";
  return "land";
}
