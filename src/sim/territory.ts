import { world as w, territory as t, cityRules as r } from "../config/balance";
import { district } from "./land";
import type { City } from "./city";

// The player starts with one district and buys the neighbours one at a time.
const cols = w.size / w.district;
export const owned = (s: Pick<City, "start" | "owned">) => s.owned ?? [r.starts[s.start][2]];
export const owns = (s: Pick<City, "start" | "owned">, x: number, z: number) => owned(s).includes(district(x, z));
// Districts that touch an owned district along an edge and are not owned yet.
export function buyable(s: Pick<City, "start" | "owned">) {
  const mine = owned(s),
    out = new Set<number>();
  for (const d of mine) {
    const c = d % cols,
      row = Math.floor(d / cols);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc,
        nr = row + dr;
      if (nc >= 0 && nc < cols && nr >= 0 && nr < cols && !mine.includes(nr * cols + nc)) out.add(nr * cols + nc);
    }
  }
  return [...out].sort((a, b) => a - b);
}
export const landPrice = (s: Pick<City, "start" | "owned" | "level">) =>
  Math.round(t.base * t.growth ** (owned(s).length - 1) * (1 + s.level * t.levelShare));
export function buyLand(s: City, d: number): City | string {
  if (!buyable(s).includes(d)) return "invalid";
  const cost = landPrice(s);
  if (s.cash < cost) return "poor";
  return { ...s, cash: s.cash - cost, owned: [...owned(s), d] };
}
