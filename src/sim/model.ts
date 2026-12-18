import { time, weights, economy, soiCapacity } from "../config/balance";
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
export const remainingCapacity = (cars: number, capacity = soiCapacity) =>
  Math.max(0, capacity - cars);
