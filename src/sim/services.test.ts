import { test, expect } from "vitest";
import {
  build,
  create,
  step,
  stats,
  quote,
  valid,
  type City,
  type Cell,
} from "./city";
import {
  report,
  state,
  reconcile,
  repair,
  personal,
  utilities,
} from "./services";
import { happiness } from "./model";
function put(s: City, kind: Cell["kind"], x: number, z: number, tier = 0) {
  s.cells[x + "," + z] = { kind, x, z, age: 0, tier };
}
function block() {
  const s = create(1, 1, false);
  s.water = true;
  put(s, "home", 96, 1, 1);
  put(s, "clinic", 90, -1);
  return s;
}
test("service requires a continuous route and uses travel time", () => {
  const s = block();
  expect(report(s).coverage.clinic).toBe(100);
  delete s.cells["93,0"];
  expect(report(s).coverage.clinic).toBe(0);
  for (let i = 90; i <= 96; i++) put(s, "soi", i, 0);
  put(s, "home", 97, 1, 1);
  put(s, "soi", 97, 0);
  expect(report(s).coverage.clinic).toBe(50);
  put(s, "road", 97, 0);
  expect(report(s).coverage.clinic).toBe(100);
});
test("old saves work, water cuts lower happiness without evicting households", () => {
  const s = JSON.parse(JSON.stringify(block()));
  expect(valid(s)).toBe(true);
  const off = reconcile({ ...s, civic: { ...state(s), waterOff: true } });
  expect(report(off).issues.has("water")).toBe(true);
  expect(stats(step(off, 8)).people).toBe(4);
  expect(stats(off).mood).toBeLessThan(stats(s).mood);
  const restored = reconcile({
    ...off,
    civic: { ...state(off), waterOff: false },
  });
  expect(stats(restored).mood).toBe(stats(s).mood);
  expect(state(restored).closed).toBe(1);
});
test("repairs cost money, expire and leave the original state intact", () => {
  const s = reconcile(block()),
    next = repair(s, "wire");
  expect(next.cash).toBe(s.cash - 15000);
  expect(report(s).issues.has("wire")).toBe(true);
  expect(report(next).issues.has("wire")).toBe(false);
  expect(report({ ...next, hour: next.hour + 72 }).issues.has("wire")).toBe(
    true,
  );
});
test("weights and household preferences are distinct", () => {
  expect(happiness([100, 100, 0, 0, 100, 0, 0, 0])).toBe(40);
  const p = report(block()).people[0];
  expect(personal(p, 0).parts).not.toEqual(personal(p, 1).parts);
  expect(report(block()).parts).toEqual(p.parts);
});
test("storm, drainage, collection chain and landfill capacity", () => {
  const s = block();
  s.civic = { ...state(s), storm: true };
  expect(utilities(s).flood).toBe(true);
  put(s, "pump", 91, -1);
  put(s, "pond", 92, -1);
  expect(utilities(s).flood).toBe(false);
  put(s, "bin", 93, -1);
  put(s, "truck", 94, -1);
  put(s, "transfer", 95, -1);
  expect(utilities(s).clean).toBe(false);
  put(s, "dump", 96, -1);
  expect(utilities(s).clean).toBe(true);
  s.civic.fill = 50000;
  expect(utilities(s).clean).toBe(false);
  put(s, "burn", 97, -1);
  expect(utilities(s).clean).toBe(true);
});
test("street upgrades cannot overwrite homes; flats require all three services", () => {
  const s = block();
  expect(quote(s, { tool: "walk", a: [96, 1], b: [96, 1] }).error).toBe(
    "streetOnly",
  );
  const p = {
    tool: "flat" as const,
    a: [98, 1] as [number, number],
    b: [98, 1] as [number, number],
  };
  expect(build(s, p)).toBeNull();
  s.level = 2;
  const flat = build(s, p)!;
  expect(stats(step(flat, 8)).people).toBe(4);
  put(flat, "school", 95, -1);
  put(flat, "police", 97, -1);
  expect(stats(step(flat, 8)).people).toBe(124);
});
test("level three requires both coverage targets and grants the bonus once", () => {
  const s = create(1, 1, false);
  s.level = 2;
  s.water = true;
  for (let z = -20; z <= 20; z += 4) {
    for (let x = 80; x <= 111; x++) put(s, "road", x, z);
    for (let x = 80; x < 110; x += 2) {
      put(s, "flat", x, z + 1, 1);
      s.cells[x + "," + (z + 1)].lot = x + "," + (z + 1);
    }
    for (let x = 85; x < 112; x += 10) put(s, "school", x, z - 1);
  }
  expect(step(s, 0.5).level).toBe(2);
  for (let z = -20; z <= 20; z += 4)
    for (let x = 86; x < 112; x += 10) put(s, "clinic", x, z - 1);
  const next = step(s, 0.5);
  expect(next.level).toBe(3);
  expect(next.cash).toBe(s.cash + 50000000);
  expect(step(next, 0.5).cash).toBe(next.cash);
});
