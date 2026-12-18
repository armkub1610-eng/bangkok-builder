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
export function restore(
  city: City,
  previous: Record<string, Cell>,
  fixed: boolean,
) {
  return { ...city, cells: { ...city.cells, ...previous }, fixed };
}
