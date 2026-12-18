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
  Math.min(99, Math.ceil(Object.values(s.cells).filter((c) => c.kind === "track").length / 12)) * Number(linked(s).size > 0);
