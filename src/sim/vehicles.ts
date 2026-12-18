import { traffic as k } from "../config/balance";
import { delay } from "./traffic";

// Pure rules for the animated vehicles. Rendering only draws what these functions decide.
export type Kind = "car" | "moto" | "taxi" | "tuk" | "bus" | "truck";
export const kinds: Kind[] = ["car", "moto", "taxi", "tuk", "bus", "truck"];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const speedOf: Record<Kind, number> = { car: 1, moto: 1.25, taxi: 1, tuk: 0.85, bus: 0.75, truck: 0.8 };

// Most vehicles alive at once for a quality preset (0 low, 1 medium, 2 high) and battery saver.
export const limit = (quality: number, saver: boolean) =>
  Math.floor(
    k.vehicles.caps[clamp(Math.round(quality), 0, k.vehicles.caps.length - 1)] *
      (saver ? k.vehicles.saverShare : 1),
  );
// How many vehicles should be on the road: scales with population and the hourly demand,
// never zero while people live in the city, never above the preset cap.
export function target(persons: number, factor: number, max: number) {
  if (persons <= 0) return 0;
  return Math.min(
    max,
    Math.max(k.vehicles.minimum, Math.round(persons * k.vehicles.perPerson * factor)),
  );
}
// Vehicle mix blends from the night mix (taxis, trucks, motorbikes) to the day mix with demand.
export function mix(factor: number): Record<Kind, number> {
  const t = clamp((factor - k.vehicles.nightBelow) / (0.7 - k.vehicles.nightBelow), 0, 1),
    out = {} as Record<Kind, number>;
  for (const kind of kinds)
    out[kind] = k.vehicles.mix.night[kind] * (1 - t) + k.vehicles.mix.day[kind] * t;
  return out;
}
export function pick(shares: Record<Kind, number>, u: number): Kind {
  let total = 0;
  for (const kind of kinds) total += shares[kind];
  let at = u * total;
  for (const kind of kinds) {
    at -= shares[kind];
    if (at < 0) return kind;
  }
  return "car";
}
// Chance that a new trip heads home: low in the morning, high in the evening.
export function homebound(hour: number) {
  const t = k.vehicles.homebound,
    h = ((hour % 24) + 24) % 24;
  for (let i = 1; i < t.length; i++)
    if (h <= t[i][0]) {
      const [h0, v0] = t[i - 1],
        [h1, v1] = t[i];
      return v0 + ((v1 - v0) * (h - h0)) / Math.max(1e-9, h1 - h0);
    }
  return t[t.length - 1][1];
}
// Progress along a path in tiles after dv visual hours. Congestion slows the vehicle.
export function advance(p: number, dv: number, kind: Kind, ratio: number) {
  return p + (dv * k.vehicles.speed * speedOf[kind]) / delay(ratio);
}
// Vehicles grow in at the start of a trip and shrink out on arrival instead of popping.
export function fade(p: number, length: number) {
  const f = k.vehicles.fadeTiles;
  return clamp(Math.min(p / f, (length - 1 - p) / f), 0, 1);
}
