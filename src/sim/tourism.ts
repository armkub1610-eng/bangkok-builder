import { tourism as k, cityRules as r, time, trade as tradeCfg } from "../config/balance";
import { baht } from "./trade";
import type { City } from "./city";
import { report } from "./services";
import { date } from "./city";

type Info = ReturnType<typeof report>;
const count = (s: City, kinds: string[]) =>
  Object.values(s.cells).filter((c) => kinds.includes(c.kind));
export const inSeason = (hour: number) => k.seasonMonths.includes(date(hour).getUTCMonth());
export const rooms = (s: City) => count(s, Object.keys(k.rooms)).reduce((n, c) => n + k.rooms[c.kind], 0);
export const stars = (s: City, info: Info) => {
  const [a, b, c] = k.ratingWeights,
    quality = (a * info.parts[3] + b * info.parts[4] + c * info.mood) / r.percent,
    luxury = count(s, ["luxury"]).length ? k.starBoost : 0;
  return Math.max(k.ratingMin, Math.min(k.ratingMax, Math.round((k.ratingMin + (k.ratingMax - k.ratingMin) * Math.min(1, quality + luxury)) * 10) / 10));
};
// Daily tourists: attractions, season, rating and a high hotel tax all change demand; rooms cap it.
export function visitors(s: City, info: Info) {
  const pull = count(s, Object.keys(k.attract)).reduce((n, c) => n + k.attract[c.kind], 0);
  if (!pull) return { arrivals: 0, served: 0, nights: 0, rating: stars(s, info), season: inSeason(s.hour), rooms: rooms(s), income: 0, hotelTax: 0 };
  const rating = stars(s, info),
    tax = s.hotel ?? 0,
    drop = Math.max(0, tax - k.taxSoft) * k.taxDrop,
    season = inSeason(s.hour),
    arrivals = Math.round((k.base + pull) * (season ? k.seasonBoost : 1) * (rating / k.ratingMax) * (1 - drop) * (1 - baht(s.hour).shift * tradeCfg.baht.tourists) * (count(s, ["airport"]).length ? 1 + k.airportBoost : 1)),
    capacity = Math.floor((rooms(s) * k.occupancy) / k.stay),
    served = Math.min(arrivals, capacity),
    nights = served * k.stay,
    roomRevenue = count(s, Object.keys(k.rooms)).reduce((n, c) => n + k.rooms[c.kind] * k.occupancy * k.roomPrice[c.kind], 0);
  const spend = served * k.stay * k.spend,
    income = Math.round((spend * s.rates[1]) / r.percent),
    hotelTax = Math.round((roomRevenue * tax) / r.percent);
  return { arrivals, served, nights, rating, season, rooms: rooms(s), income, hotelTax };
}
// Trailing 365 day total of tourists, so `tourists` is "per year" without storing a list.
export const trail = (total: number | undefined, today: number) =>
  Math.round((total ?? 0) * (1 - 1 / r.days) + today);

// Festivals: readiness (0 to 1) from the services the city has when the date arrives.
export function readiness(s: City, info: Info, need: Record<string, number>) {
  const have: Record<string, number> = {
    bin: count(s, ["bin"]).length,
    police: info.coverage.police || 0,
    clinic: info.coverage.clinic || 0,
    bus: count(s, ["busstop"]).length,
  };
  const parts = Object.entries(need).map(([n, v]) => Math.min(1, (have[n] || 0) / v));
  return parts.reduce((a, b) => a + b, 0) / parts.length;
}
// Days until the next time a festival date comes round (0 means today).
export function daysUntil(hour: number, month: number, day: number) {
  for (let n = 0; n <= 366; n++) {
    const d = date(hour + n * time.day);
    if (d.getUTCMonth() === month && d.getUTCDate() === day) return n;
  }
  return 366;
}
export function festivals(s: City, info: Info) {
  return [...k.festivals, ...k.worldEvents.filter((w) => w.level <= s.level)].map((f) => ({
    key: f.key,
    left: daysUntil(s.hour, f.month, f.day),
    readiness: readiness(s, info, f.need),
    revenue: f.revenue,
  }));
}
export const validTourism = (s: { tourists?: unknown; festivalLog?: unknown }) =>
  s.tourists === undefined || (typeof s.tourists === "number" && Number.isFinite(s.tourists) && s.tourists >= 0 && s.tourists <= 1e12);
