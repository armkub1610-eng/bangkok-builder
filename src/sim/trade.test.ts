import { test, expect } from "vitest";
import { create, key, valid, stats, type City, type Cell } from "./city";
import { report } from "./services";
import { trade, baht, harvest } from "./trade";
import { apply } from "./events";
import { visitors } from "./tourism";
import { trade as t, cityRules as r, time } from "../config/balance";
import { categories } from "../ui/menu";

const [cx, cz] = r.starts[0];
const cell = (x: number, z: number, kind: Cell["kind"], tier = 0): Cell => ({ x, z, kind, tier, age: 0 });
const put = (s: City, ...cs: Cell[]): City => ({
  ...s,
  cells: { ...s.cells, ...Object.fromEntries(cs.map((c) => [key(c.x, c.z), c])) },
});
const base = (...extra: Cell[]) => {
  const cs: Cell[] = [];
  for (let j = 1; j <= 5; j++) cs.push(cell(cx, cz - j, "soi"), cell(cx - 1, cz - j, "home", 2), cell(cx + 1, cz - j, "shop", 1));
  return put({ ...create(0, 1, false), water: true, level: 4, hour: 160 * time.day }, ...cs, ...extra);
};
const SHOPS = 5;

test("without local production everything is imported at +20%", () => {
  const x = trade(base(), SHOPS);
  expect(x.exportedUnits).toBe(0);
  expect(x.importedUnits).toBe(SHOPS * Object.values(t.demand).reduce((n, v) => n + v, 0));
  const rice = x.ledger[0];
  expect(rice.importCost).toBe(Math.round(SHOPS * t.demand.rice * t.price.rice * (1 + t.importMarkup) * (1 - x.rate)));
  expect(x.balance).toBeLessThan(0);
  expect(x.importShare).toBe(1);
});

test("farms with a mill supply the shops; surplus is exported only through a port", () => {
  const farms = Array.from({ length: 6 }, (_, i) => cell(cx + 3, cz - 1 - i, "farm"));
  const plain = base(...farms, cell(cx + 4, cz - 1, "mill"));
  const x = trade(plain, SHOPS);
  expect(x.ledger[0].imported).toBe(0);
  expect(x.exportedUnits).toBe(0);
  const withPort = put(plain, cell(cx + 4, cz - 2, "riverport"));
  const y = trade(withPort, SHOPS);
  expect(y.ledger[0].exported).toBeGreaterThan(0);
  expect(y.exportIncome).toBeGreaterThan(0);
  expect(y.cityIncome).toBeGreaterThan(0);
  expect(y.importShare).toBeLessThan(x.importShare + 1e-9);
});

test("no mill halves the rice value; goods need a warehouse to be exported", () => {
  const farms = Array.from({ length: 4 }, (_, i) => cell(cx + 3, cz - 1 - i, "farm"));
  const raw = trade(base(...farms), SHOPS).ledger[0].made,
    milled = trade(base(...farms, cell(cx + 4, cz - 1, "mill")), SHOPS).ledger[0].made;
  expect(raw).toBeCloseTo(milled * t.rawShare, 6);
  const fac = [cell(cx + 3, cz - 1, "factory"), cell(cx + 3, cz - 2, "factory"), cell(cx + 4, cz - 1, "riverport")];
  expect(trade(base(...fac), SHOPS).ledger.find((l) => l.item === "goods")!.exported).toBe(0);
  expect(trade(base(...fac, cell(cx + 4, cz - 3, "warehouse")), SHOPS).ledger.find((l) => l.item === "goods")!.exported).toBeGreaterThan(0);
});

test("harvest season raises yield and a flood destroys the rice", () => {
  const farms = Array.from({ length: 4 }, (_, i) => cell(cx + 3, cz - 1 - i, "farm"));
  const june = base(...farms), nov = { ...june, hour: 320 * time.day };
  expect(harvest(nov.hour)).toBe(true);
  expect(harvest(june.hour)).toBe(false);
  expect(trade(nov, SHOPS).ledger[0].made).toBeGreaterThan(trade(june, SHOPS).ledger[0].made);
  const flooded = apply(june, "flood", 160, report(june));
  expect(trade(flooded, SHOPS).ledger[0].made).toBe(0);
});

test("the baht moves by quarter and changes trade and tourism both ways", () => {
  const seen = new Set<number>();
  for (let q = 0; q < 30; q++) seen.add(baht(q * 91.25 * time.day + 1).shift);
  expect(seen.size).toBeGreaterThan(2);
  expect(baht(5)).toEqual(baht(5));
  const farms = Array.from({ length: 6 }, (_, i) => cell(cx + 3, cz - 1 - i, "farm"));
  const s = base(...farms, cell(cx + 4, cz - 1, "mill"), cell(cx + 4, cz - 2, "riverport"));
  let strong: City | undefined, weak: City | undefined;
  for (let q = 0; q < 40 && !(strong && weak); q++) {
    const c = { ...s, hour: q * 91.25 * time.day + 1 };
    if (baht(c.hour).shift > 0) strong ??= c;
    if (baht(c.hour).shift < 0) weak ??= c;
  }
  expect(trade(weak!, SHOPS).exportIncome).toBeGreaterThan(trade(strong!, SHOPS).exportIncome);
  const temple = put(weak!, cell(cx + 5, cz - 1, "temple"), cell(cx + 5, cz - 3, "hotel")),
    templeStrong = put({ ...strong!, cells: temple.cells }, cell(cx + 5, cz - 5, "park"));
  expect(visitors(temple, report(temple)).arrivals).toBeGreaterThanOrEqual(visitors(templeStrong, report(templeStrong)).arrivals);
});

test("trade lifts city income, factories pollute, and saves still load", () => {
  const farms = Array.from({ length: 6 }, (_, i) => cell(cx + 3, cz - 1 - i, "farm"));
  const rich = base(...farms, cell(cx + 4, cz - 1, "mill"), cell(cx + 4, cz - 2, "riverport"));
  expect(stats(rich).trade.cityIncome).toBeGreaterThan(0);
  expect(stats(rich).business).toBeGreaterThan(stats(base()).business);
  const dirty = put(base(), cell(cx + 4, cz - 1, "factory"));
  expect(report(dirty).parts[3]).toBeLessThan(report(base()).parts[3]);
  expect(valid(JSON.parse(JSON.stringify(create(0))))).toBe(true);
  expect(valid({ ...create(0), ppp: true })).toBe(true);
  expect(valid({ ...create(0), ppp: "yes" } as unknown as City)).toBe(false);
  const tools = categories.find((c) => c.id === "industry")!.tools;
  for (const k of ["farm", "mill", "factory", "warehouse", "riverport"]) expect(tools).toContain(k);
});

test("every producer exports through a channel that can carry it; orchids need the air cargo", () => {
  const orchids = [cell(cx + 3, cz - 1, "orchid"), cell(cx + 3, cz - 2, "orchid")];
  expect(trade(base(...orchids, cell(cx + 4, cz - 1, "riverport")), SHOPS).ledger.find((l) => l.item === "orchid")!.exported).toBe(0);
  expect(trade(base(...orchids, cell(cx + 4, cz - 1, "cargo")), SHOPS).ledger.find((l) => l.item === "orchid")!.exported).toBe(20);
  const parts = [cell(cx + 3, cz - 1, "carplant"), cell(cx + 3, cz - 3, "warehouse"), cell(cx + 4, cz - 1, "railyard")];
  const noSchool = trade(base(...parts), SHOPS).ledger.find((l) => l.item === "parts")!;
  expect(noSchool.made).toBe(0);
  const withSchool = trade(base(...parts, cell(cx + 5, cz - 1, "university")), SHOPS).ledger.find((l) => l.item === "parts")!;
  expect(withSchool.exported).toBe(12);
});

test("a deal raises seafood income; digital goods need no port", async () => {
  const shrimp = [cell(cx + 3, cz - 1, "shrimp"), cell(cx + 4, cz - 1, "deepport")];
  const plain = trade(base(...shrimp), SHOPS), dealt = trade({ ...base(...shrimp), deal: 999 * time.day }, SHOPS);
  expect(dealt.deal).toBe(true);
  expect(dealt.exportIncome).toBeGreaterThan(plain.exportIncome);
  const dig = trade(base(cell(cx + 3, cz - 1, "techoffice"), cell(cx + 5, cz - 1, "university")), SHOPS).ledger.find((l) => l.item === "digital")!;
  expect(dig.exported).toBe(15);
});

test("trucks load the roads and a truck ban cuts it; green belt stops sprawl", async () => {
  const { plan } = await import("./traffic");
  const { sprawl } = await import("./trade");
  const city = put(base(), cell(cx, cz - 6, "soi"), cell(cx + 1, cz - 6, "factory"));
  const heavy = plan(city).trips.filter((q) => q.freight);
  expect(heavy.length).toBe(1);
  const banned = plan({ ...city, policies: ["truckBan"] }).trips.filter((q) => q.freight);
  expect(banned[0].veh).toBeCloseTo(heavy[0].veh * t.freight.ban, 6);
  expect(heavy[0].veh).toBeGreaterThan(0);
  const farm = base(...[cell(cx - 2, cz - 1, "farm")]);
  const homes = put(farm, ...[0, 1, 2, 3].map((i) => cell(cx - 3, cz - 1 - i, "home", 1)));
  expect(sprawl(homes)).toContain(key(cx - 2, cz - 1));
  expect(sprawl({ ...homes, greenBelt: true })).toEqual([]);
  expect(valid({ ...create(0), deal: 5, greenBelt: true })).toBe(true);
  expect(valid({ ...create(0), deal: -1 } as City)).toBe(false);
});

test("a river port moves goods by boat, so trucks carry less; old rentals need renovation", async () => {
  const { plan } = await import("./traffic");
  const { worn, renovate, occupancy } = await import("./economy");
  const fac = put(base(), cell(cx, cz - 6, "soi"), cell(cx + 1, cz - 6, "factory"));
  const trucks = plan(fac).trips.find((q) => q.freight)!.veh;
  const boats = plan(put(fac, cell(cx + 2, cz - 6, "riverport"))).trips.find((q) => q.freight)!.veh;
  expect(boats).toBeCloseTo(trucks * t.freightBoat.cut, 6);
  const old = put(base(), { ...cell(cx + 3, cz - 2, "market"), age: t.renovate.years * r.days * time.day });
  const mk = old.cells[key(cx + 3, cz - 2)];
  expect(worn(mk)).toBe(true);
  const people = [{ x: mk.x, z: mk.z, size: 9999 }];
  const fresh = occupancy(old, { ...mk, age: 0 }, people, []);
  expect(occupancy(old, mk, people, [])).toBeCloseTo(fresh * t.renovate.occupancy, 6);
  const fixed = renovate({ ...old, cash: 1e9 }, key(mk.x, mk.z));
  expect(worn(fixed.cells[key(mk.x, mk.z)])).toBe(false);
  expect(fixed.cash).toBeLessThan(1e9);
});
