import { tourism as k } from "../config/balance";
import type { City, Point } from "./city";
import { key } from "./city";

// A station only works when track tiles join it to at least `track.min` stations. Tracks touch
// each other and stations on their four sides.
export function linked(s: City): Set<string> {
  const cells = Object.values(s.cells),
    track = new Set(cells.filter((c) => c.kind === "track").map((c) => key(c.x, c.z))),
    stations = cells.filter((c) => k.rail.kinds.includes(c.kind)),
    side = ([x, z]: Point): Point[] => [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]],
    seen = new Set<string>(),
    ok = new Set<string>();
  for (const st of stations) {
    const id = key(st.x, st.z);
    if (seen.has(id)) continue;
    // Flood from this station across track tiles, collecting every station touched.
    const group = new Set<string>([id]),
      queue: Point[] = [[st.x, st.z]],
      visited = new Set<string>([id]);
    while (queue.length) {
      const p = queue.pop()!;
      for (const q of side(p)) {
        const qk = key(q[0], q[1]);
        if (visited.has(qk)) continue;
        const c = s.cells[qk];
        if (track.has(qk)) {
          visited.add(qk);
          queue.push(q);
        } else if (c && k.rail.kinds.includes(c.kind) && (track.has(key(p[0], p[1])) || group.has(key(p[0], p[1])))) {
          visited.add(qk);
          group.add(qk);
          queue.push(q);
        }
      }
    }
    for (const g of group) seen.add(g);
    if (group.size >= k.track.min) for (const g of group) ok.add(g);
  }
  return ok;
}
// Trains on the network: one per started 12 track tiles of each working line.
export const trains = (s: City) =>
  Math.min(k.track.maxTrains, Math.ceil(Object.values(s.cells).filter((c) => c.kind === "track").length / k.track.perTrain)) * Number(linked(s).size > 0);
// Routes the trains are drawn on. Each connected group of track and stations gives one route:
// the longest shortest path between two of its tiles, so trains shuttle end to end. A group
// runs trains only when it joins at least `track.min` stations.
export function lines(s: City): { path: Point[]; trains: number }[] {
  const rail = new Map<string, Point>();
  for (const c of Object.values(s.cells))
    if (c.kind === "track" || k.rail.kinds.includes(c.kind)) rail.set(key(c.x, c.z), [c.x, c.z]);
  const side = ([x, z]: Point): Point[] => [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]],
    // Breadth-first search; returns the tiles reached in order and each tile's parent.
    sweep = (from: Point) => {
      const parent = new Map<string, string | undefined>([[key(from[0], from[1]), undefined]]),
        order: Point[] = [from];
      for (let i = 0; i < order.length; i++)
        for (const q of side(order[i])) {
          const id = key(q[0], q[1]);
          if (rail.has(id) && !parent.has(id)) {
            parent.set(id, key(order[i][0], order[i][1]));
            order.push(rail.get(id)!);
          }
        }
      return { parent, order };
    },
    seen = new Set<string>(),
    out: { path: Point[]; trains: number }[] = [];
  for (const [id, start] of rail) {
    if (seen.has(id)) continue;
    const group = sweep(start).order;
    for (const p of group) seen.add(key(p[0], p[1]));
    const end = group[group.length - 1],
      back = sweep(end),
      path: Point[] = [];
    let at: string | undefined = key(back.order[back.order.length - 1][0], back.order[back.order.length - 1][1]);
    while (at) {
      path.push(rail.get(at)!);
      at = back.parent.get(at);
    }
    const kinds = group.map((p) => s.cells[key(p[0], p[1])].kind),
      stations = kinds.filter((kind) => k.rail.kinds.includes(kind)).length,
      track = kinds.filter((kind) => kind === "track").length;
    out.push({
      path,
      trains: stations >= k.track.min && track > 0 && path.length > 1 ? Math.min(k.track.maxTrains, Math.ceil(track / k.track.perTrain)) : 0,
    });
  }
  return out;
}
