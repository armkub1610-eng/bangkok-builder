import { test, expect } from "vitest";
import { create, key, valid, build, quote, stats, type City, type Cell } from "./city";
import {
  plan,
  evaluate,
  summary,
  profile,
  isRush,
  modeShares,
  isJunction,
  colorOf,
  delay,
  fares,
  tolls,
} from "./traffic";
import { cityRules as r, traffic as k } from "../config/balance";

// Test town: main road east-west, one soi going north from the middle junction.
// Flats line the soi and the west main road; the only shop sits at the east end.
function town(signal = false, extra: (c: Record<string, Cell>, x: number, z: number) => void = () => {}): City {
  const s = create(0),
    [x, z] = r.starts[0],
    cells = { ...s.cells },
    put = (c: Cell) => (cells[key(c.x, c.z)] = c);
  for (let j = 1; j <= 12; j++) {
    put({ x, z: z - j, kind: "soi", tier: 0, age: 0 });
    for (const side of [-2, 1]) {
      const id = key(x + side, z - j);
      cells[id] = { x: x + side, z: z - j, kind: "flat", tier: 1, age: 0, lot: id };
    }
  }
  for (let i = 3; i <= 9; i += 2) {
    const id = key(x - i, z + 1);
    cells[id] = { x: x - i, z: z + 1, kind: "flat", tier: 1, age: 0, lot: id };
  }
  cells[key(x + 8, z + 1)] = { x: x + 8, z: z + 1, kind: "shop", tier: 1, age: 0 };
  if (signal) cells[key(x, z)] = { ...cells[key(x, z)], signal: true };
  extra(cells, x, z);
  return { ...s, cells };
}
const jam = (s: City, hour: number, storm = false) =>
  evaluate(s, plan(s).loads, hour, storm);

test("hourly demand profile peaks in both rush hours", () => {
  expect(profile(8)).toBe(1);
  expect(profile(17)).toBe(1);
  expect(profile(3)).toBeLessThan(0.2);
  expect(profile(13)).toBeLessThan(profile(8));
  expect(isRush(7.5)).toBe(true);
  expect(isRush(12)).toBe(false);
  expect(isRush(17)).toBe(true);
});

test("a crowded soi turns red in the morning rush and clears overnight", () => {
  const s = town(),
    p = plan(s),
    [x, z] = r.starts[0],
    morning = evaluate(s, p.loads, 8),
    night = evaluate(s, p.loads, 3);
  expect(p.persons).toBeGreaterThan(0);
  expect(colorOf(morning.get(key(x, z - 3))!.ratio)).toBe("#d9362b");
  expect(night.get(key(x, z - 3))!.ratio).toBeLessThan(0.5);
});

test("a traffic light at the busy junction improves it", () => {
  const [x, z] = r.starts[0],
    before = jam(town(), 8).get(key(x, z))!,
    after = jam(town(true), 8).get(key(x, z))!;
  expect(isJunction(town(), town().cells[key(x, z)])).toBe(true);
  expect(before.ratio).toBeGreaterThan(0);
  expect(after.ratio).toBeLessThan(before.ratio);
  expect(after.accidents).toBeLessThan(before.accidents);
});

test("a manual green split can make a junction worse than automatic", () => {
  const [x, z] = r.starts[0],
    auto = jam(town(true), 8).get(key(x, z))!,
    bad = jam(
      town(true, (c, x, z) => {
        c[key(x, z)] = { ...c[key(x, z)], green: k.greenMax };
      }),
      8,
    ).get(key(x, z))!;
  expect(bad.ratio).toBeGreaterThan(auto.ratio);
});

test("a duty officer helps only in rush hour", () => {
  const [x, z] = r.starts[0],
    duty = (c: Record<string, Cell>, x: number, z: number) => {
      c[key(x, z)] = { ...c[key(x, z)], signal: true, duty: true };
    },
    plain = town(true),
    cop = town(true, duty);
  expect(jam(cop, 8).get(key(x, z))!.ratio).toBeLessThan(
    jam(plain, 8).get(key(x, z))!.ratio,
  );
  expect(jam(cop, 13).get(key(x, z))!.ratio).toBeCloseTo(
    jam(plain, 13).get(key(x, z))!.ratio,
    6,
  );
});

test("rain slows traffic by raising the load on every road", () => {
  const s = town(),
    [x, z] = r.starts[0],
    dry = jam(s, 8).get(key(x, z - 3))!.ratio,
    wet = jam(s, 8, true).get(key(x, z - 3))!.ratio;
  expect(wet).toBeCloseTo(dry / k.rain, 6);
});

test("wider roads carry more cars before congesting", () => {
  expect(k.capacity.avenue).toBeGreaterThan(k.capacity.road);
  expect(k.capacity.road).toBeGreaterThan(k.capacity.soi);
  expect(delay(2)).toBeGreaterThan(delay(0.5));
  expect(delay(0)).toBe(1);
});

test("mode choice follows time and cost", () => {
  const car = modeShares(10, 1, undefined, false);
  expect(car).toEqual({ car: 1, bus: 0, win: 0, boat: 0 });
  const mixed = modeShares(10, 1, 2, true);
  expect(mixed.car + mixed.bus + mixed.win).toBeCloseTo(1, 9);
  expect(mixed.bus).toBeGreaterThan(0);
  expect(mixed.win).toBeGreaterThan(0);
  const stuck = modeShares(10, 3, 2, true);
  expect(stuck.car).toBeLessThan(mixed.car);
  expect(modeShares(30, 1, undefined, true).win).toBe(0);
});

test("motorbike taxi stands and bus stops pull people off the road", () => {
  const base = town(),
    [x, z] = r.starts[0],
    withTransit = town(false, (c, x, z) => {
      for (const [dx, dz] of [
        [-1, 0],
        [4, 0],
        [-3, -2],
      ])
        c[key(x + dx, z + dz - (dz ? 0 : 1))] = {
          x: x + dx,
          z: z + dz - (dz ? 0 : 1),
          kind: "busstop",
          tier: 0,
          age: 0,
        };
      c[key(x - 2, z - 3)] = { x: x - 2, z: z - 3, kind: "win", tier: 0, age: 0 };
    });
  expect(plan(base).shares.car).toBe(1);
  expect(plan(withTransit).shares.car).toBeLessThan(1);
  expect(
    jam(withTransit, 8).get(key(x, z - 3))!.ratio,
  ).toBeLessThan(jam(base, 8).get(key(x, z - 3))!.ratio);
});

test("summary reports commute time and worst junctions", () => {
  const s = town(),
    p = plan(s),
    rush = summary(s, p, 8),
    night = summary(s, p, 3);
  expect(rush.rush).toBe(true);
  expect(rush.minutes).toBeGreaterThan(night.minutes);
  expect(rush.minutes).toBeGreaterThanOrEqual(rush.free);
  expect(rush.red).toBeGreaterThan(0);
  expect(rush.junctions[0].junction).toBe(true);
  expect(night.red).toBe(0);
});

test("transit buildings must touch a street and old saves stay valid", () => {
  const s = create(0),
    [x, z] = r.starts[0];
  const far = quote(s, { tool: "win", a: [x, z - 4], b: [x, z - 4] });
  expect(far.error).toBe("needRoad");
  const ok = quote(s, { tool: "win", a: [x, z - 1], b: [x, z - 1] });
  expect(ok.error).toBe("");
  const built = build(s, { tool: "win", a: [x, z - 1], b: [x, z - 1] })!;
  expect(built.cells[key(x, z - 1)].kind).toBe("win");
  expect(valid(built)).toBe(true);
  expect(valid(JSON.parse(JSON.stringify(s)))).toBe(true);
  expect(
    valid({ ...s, cells: { ...s.cells, [key(x, z)]: { ...s.cells[key(x, z)], green: 5 } } }),
  ).toBe(false);
});

test("buses need a depot, and fares earn money only when people ride", () => {
  const stops = (c: Record<string, Cell>, x: number, z: number) => {
    for (const [dx, dz] of [
      [-1, -1],
      [-1, -2],
      [4, 1],
    ])
      c[key(x + dx, z + dz)] ??= {
        x: x + dx,
        z: z + dz,
        kind: "busstop",
        tier: 0,
        age: 0,
      };
  };
  const noDepot = town(false, stops),
    depot = town(false, (c, x, z) => {
      stops(c, x, z);
      c[key(x + 2, z - 4)] = { x: x + 2, z: z - 4, kind: "depot", tier: 0, age: 0 };
    });
  expect(plan(noDepot).shares.bus).toBe(0);
  expect(plan(depot).shares.bus).toBeGreaterThan(0);
  expect(fares(noDepot, plan(noDepot))).toBe(0);
  const cheap = fares({ ...depot, fare: k.fare.min }, plan({ ...depot, fare: k.fare.min }));
  expect(fares(depot, plan(depot))).toBeGreaterThan(0);
  expect(cheap).toBeGreaterThan(0);
  expect(
    plan({ ...depot, fare: k.fare.min }).shares.bus,
  ).toBeGreaterThan(plan({ ...depot, fare: k.fare.max }).shares.bus);
});

test("6-lane roads and expressways carry more and are priced from the design", () => {
  expect(k.capacity.boulevard).toBe(5000);
  expect(k.capacity.expressway).toBe(8000);
  expect(r.prices.boulevard).toBe(1200000);
  expect(r.prices.expressway).toBe(8000000);
  const s = { ...create(0), level: 3 },
    [x, z] = r.starts[0];
  const q = quote(s, { tool: "boulevard", a: [x, z - 1], b: [x, z - 4] });
  expect(q.error).toBe("");
  expect(q.positions.length).toBe(4);
  expect(q.cost).toBe(4 * 1200000);
  expect(quote({ ...s, level: 1 }, { tool: "expressway", a: [x, z - 1], b: [x, z - 2] }).error).toBe("lockedLevel");
});

test("an upgraded road clears a jam that a soi cannot", () => {
  const [x, z] = r.starts[0],
    soi = jam(town(), 8).get(key(x, z - 3))!.ratio,
    wide = jam(
      town(false, (c, x, z) => {
        for (let j = 1; j <= 12; j++)
          c[key(x, z - j)] = { x, z: z - j, kind: "boulevard", tier: 0, age: 0 };
      }),
      8,
    ).get(key(x, z - 3))!.ratio;
  expect(wide).toBeLessThan(soi / 5);
});

test("a pier can be placed on every starting district shore", () => {
  for (const start of [0, 1, 2]) {
    const s = { ...create(start), level: 3 },
      [cx, cz] = r.starts[start];
    let found = false;
    for (let x = cx - 60; x <= cx + 60 && !found; x++)
      for (let z = cz - 60; z <= cz + 60 && !found; z++)
        if (quote(s, { tool: "pier", a: [x, z], b: [x, z] }).error === "") found = true;
    expect(found, "start " + start).toBe(true);
  }
  const far = quote({ ...create(0), level: 3 }, { tool: "pier", a: [r.starts[0][0], r.starts[0][1] - 1], b: [r.starts[0][0], r.starts[0][1] - 1] });
  expect(far.error).toBe("needWater");
});

test("river express draws riders off the road and earns fares", () => {
  const piers = (c: Record<string, Cell>, x: number, z: number) => {
    for (const [dx, dz] of [
      [-3, -6],
      [7, 3],
    ])
      c[key(x + dx, z + dz)] = { x: x + dx, z: z + dz, kind: "pier", tier: 0, age: 0 };
  };
  const base = town(),
    boat = town(false, piers);
  expect(plan(base).shares.boat).toBe(0);
  expect(plan(boat).shares.boat).toBeGreaterThan(0);
  expect(fares(boat, plan(boat))).toBeGreaterThan(0);
  expect(plan(boat).shares.car).toBeLessThan(plan(base).shares.car);
});

test("expressway tolls come only from drivers who use it", () => {
  const [x, z] = r.starts[0];
  const fast = town(false, (c, x, z) => {
    for (let i = 1; i <= 9; i++)
      c[key(x + i, z)] = { x: x + i, z, kind: "expressway", tier: 0, age: 0 };
  });
  expect(tolls(plan(town()))).toBe(0);
  expect(tolls(plan(fast))).toBeGreaterThan(0);
  expect(fast.cells[key(x + 1, z)].kind).toBe("expressway");
});

test("traffic policies trade road space and business income", () => {
  const [x, z] = r.starts[0],
    on = (name: string): City => ({ ...town(), policies: [name] }),
    main = (s: City) => jam(s, 8).get(key(x + 2, z))!.ratio;
  expect(main(on("noParking"))).toBeLessThan(main(town()));
  expect(main(on("busLane"))).toBeGreaterThan(main(town()));
  expect(jam(on("flex"), 8).get(key(x, z - 3))!.ratio).toBeLessThan(
    jam(town(), 8).get(key(x, z - 3))!.ratio,
  );
  expect(stats(on("noParking")).business).toBeLessThan(stats(town()).business);
  expect(valid({ ...create(0), policies: ["flex"] })).toBe(true);
  expect(valid({ ...create(0), policies: ["bogus"] })).toBe(false);
});
