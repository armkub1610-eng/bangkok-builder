import { around, key, road, type Cell, type City, type Point } from "./city";
import { frontage, headcount } from "./services";
import { cityRules as rules } from "../config/balance";

// A removal records only affected tiles, so undo never rewinds the clock or tax ledger.
export function demolition(city: City, point: Point) {
  const selected = city.cells[key(...point)];
  const positions: Point[] = [],
    previous: Record<string, Cell> = {};
  let error = "",
    label = "",
    displaced = 0;
  const cells = { ...city.cells };
  function remember(c: Cell) {
    const k = key(c.x, c.z);
    previous[k] = c;
  }
  if (!selected) error = "nothing";
  else if (selected.kind === "main") {
    const mods = selected.mods || [];
    label = selected.signal ? "signal" : mods.at(-1) || "";
    if (!label) error = "protectedRoad";
    else {
      remember(selected);
      positions.push(point);
      cells[key(...point)] = selected.signal
        ? { ...selected, signal: false, duty: false, green: undefined }
        : { ...selected, mods: mods.slice(0, -1) };
    }
  } else {
    label = selected.kind;
    const lot =
      selected.kind === "flat"
        ? Object.values(city.cells).filter(
            (c) => c.kind === "flat" && selected.lot && c.lot === selected.lot,
          )
        : [selected];
    if (!lot.length) error = "nothing";
    for (const c of lot) {
      remember(c);
      positions.push([c.x, c.z]);
      delete cells[key(c.x, c.z)];
      displaced += headcount(c);
    }
    if (road(selected)) {
      const next = { ...city, cells };
      for (const c of Object.values(cells)) {
        if (
          c.signal &&
          around(c.x, c.z).some(([x, z]) => x === point[0] && z === point[1]) &&
          frontage(next, c).length < 3
        ) {
          remember(c);
          cells[key(c.x, c.z)] = {
            ...c,
            signal: false,
            duty: false,
            green: undefined,
          };
        }
        if (!c.tier || !["home", "shop", "flat"].includes(c.kind)) continue;
        if (
          !frontage(city, c).some((n) => n === selected) ||
          frontage(next, c).length
        )
          continue;
        remember(c);
        displaced += headcount(c);
        cells[key(c.x, c.z)] = { ...c, age: 0, tier: 0 };
      }
    }
  }
  const center = rules.starts[city.start];
  const lamp =
    selected?.kind === "main" &&
    label === "lamp" &&
    point[0] === center[0] &&
    point[1] === center[1];
  return {
    positions,
    error,
    cost: 0,
    label,
    displaced,
    previous,
    next: { ...city, cells, fixed: lamp ? false : city.fixed },
  };
}
// Dragging the tool clears every tile in the rectangle from a to b in one action. Empty tiles
// and the original main road are skipped, an apartment is cleared whole, and one undo puts
// everything back. A single tile behaves exactly as before.
export function demolishArea(city: City, a: Point, b: Point) {
  if (a[0] === b[0] && a[1] === b[1]) return demolition(city, a);
  const x0 = Math.min(a[0], b[0]),
    x1 = Math.max(a[0], b[0]),
    z0 = Math.min(a[1], b[1]),
    z1 = Math.max(a[1], b[1]),
    previous: Record<string, Cell> = {},
    seen = new Set<string>(),
    positions: Point[] = [];
  let next = city,
    displaced = 0;
  if ((x1 - x0 + 1) * (z1 - z0 + 1) > rules.demolishMax)
    return { positions, error: "tooBig", cost: 0, label: "area", displaced, previous, next };
  for (let x = x0; x <= x1; x++)
    for (let z = z0; z <= z1; z++) {
      const c = next.cells[key(x, z)];
      if (!c || c.kind === "main") continue;
      const q = demolition(next, [x, z]);
      if (q.error) continue;
      // Keep the first record of each tile: that is how it looked before the drag.
      for (const [k, old] of Object.entries(q.previous)) if (!(k in previous)) previous[k] = old;
      for (const p of q.positions)
        if (!seen.has(key(...p))) {
          seen.add(key(...p));
          positions.push(p);
        }
      displaced += q.displaced;
      next = q.next;
    }
  return { positions, error: positions.length ? "" : "nothing", cost: 0, label: "area", displaced, previous, next };
}
export function restore(
  city: City,
  previous: Record<string, Cell>,
  fixed: boolean,
) {
  return { ...city, cells: { ...city.cells, ...previous }, fixed };
}
