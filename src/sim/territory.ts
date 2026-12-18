import { world as w, territory as t, cityRules as r } from "../config/balance";
import { district } from "./land";
import type { City } from "./city";

// The player starts with one district and buys the neighbours one at a time.
const cols = w.size / w.district;
type Land = Pick<City, "start" | "owned"> & Partial<Pick<City, "open" | "mode">>;
export const owned = (s: Land) => s.owned ?? [r.starts[s.start][2]];
// Open map: every district, the coast and the island are buildable. Sandbox is always open.
export const isOpen = (s: Land) => !!s.open || s.mode === r.free;
export const owns = (s: Land, x: number, z: number) => isOpen(s) || owned(s).includes(district(x, z));
// Switching a save to the open map keeps the bought districts and cannot be undone.
export const openMap = (s: City): City => (s.open ? s : { ...s, open: true });
// Districts that touch an owned district along an edge and are not owned yet.
export function buyable(s: Land) {
  if (isOpen(s)) return [];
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
