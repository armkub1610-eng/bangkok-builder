import { time, weights, economy, soiCapacity, clock } from "../config/balance";
export const advance = (hour: number, speed: number) =>
  hour + (speed * time.tickMs) / time.second;
export const tax = (income: number, rate = economy.tax) => income * rate;
export function happiness(scores: number[]) {
  if (scores.length !== weights.length) throw Error("Invalid component count");
  return (
    scores.reduce((sum, s, i) => sum + s * weights[i], 0) /
    weights.reduce((a, b) => a + b)
  );
}
// Visual clock hours per economy calendar hour. Time of day moves slower than the calendar.
export const visualRatio = clock.visualDaySeconds / clock.economyDaySeconds;
export const visualAdvance = (hour: number, speed: number) =>
  hour + (speed * time.tickMs) / time.second / visualRatio;
// Real seconds for one in-game day at a speed, on the visual clock or the calendar.
export const visualDaySeconds = (speed: number) =>
  speed > 0 ? clock.visualDaySeconds / speed : Infinity;
export const calendarDaySeconds = (speed: number) =>
  speed > 0 ? clock.economyDaySeconds / speed : Infinity;
// Time of day (0 to 24) of a save: older saves have no visual clock and follow the calendar.
export const timeOfDay = (s: { hour: number; vhour?: number }) =>
  (s.vhour ?? s.hour) % clock.hoursPerDay;
export const remainingCapacity = (cars: number, capacity = soiCapacity) =>
  Math.max(0, capacity - cars);
