import { test, expect } from "vitest";
import { create, build, stats, valid, type Point } from "./city";
import { demolition, restore } from "./demolition";
test("empty land and original streets are protected", () => {
  const s = create();
  expect(demolition(s, [-12, 9]).error).toBe("protectedRoad");
  expect(demolition(s, [0, 0]).error).toBe("nothing");
  expect(build(s, { tool: "demolish", a: [-12, 9], b: [-12, 9] })).toBeNull();
});
test("removing the last access road vacates housing, undo restores original attachments", () => {
  const s = create(1);
  s.water = true;
  s.cells["96,1"] = {
    x: 96,
    z: 1,
    kind: "road",
    age: 0,
    tier: 0,
    mods: ["lamp", "cctv"],
  };
  s.cells["96,2"] = { x: 96, z: 2, kind: "home", tier: 2, age: 18 };
  s.cells["96,0"].signal = true;
  const q = demolition(s, [96, 1]);
  expect(q.displaced).toBe(5);
  expect(q.next.cells["96,0"].signal).toBe(false);
  expect(stats(q.next).people).toBe(0);
  expect(stats(s).people).toBe(5);
  expect(q.next.cash).toBe(s.cash);
  const restored = restore({ ...q.next, hour: 42 }, q.previous, s.fixed);
  expect(restored.cells).toEqual(s.cells);
  expect(restored.hour).toBe(42);
});
test("any tile clears only the selected apartment footprint", () => {
  const s = create(1);
  s.level = 2;
  const p: Point = [98, 1];
  const built = build(s, { tool: "flat", a: p, b: p })!;
  built.cells["98,1"].tier = 1;
  const q = demolition(built, [99, 2]);
  expect(q.positions.length).toBe(4);
  expect(q.displaced).toBe(120);
  expect(q.next.cells).toEqual(s.cells);
  expect(valid(q.next)).toBe(true);
  expect(restore(q.next, q.previous, false)).toEqual(built);
});
test("street fixture removal keeps the original road", () => {
  const s = create(1);
  s.cells["96,0"].mods = ["lamp", "cctv"];
  const q = demolition(s, [96, 0]);
  expect(q.label).toBe("cctv");
  expect(q.next.cells["96,0"].mods).toEqual(["lamp"]);
  expect(q.next.cells["96,0"].kind).toBe("main");
});
