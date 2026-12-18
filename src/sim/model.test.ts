import { test, expect } from "vitest";
import { advance, tax, happiness, remainingCapacity } from "./model";
import { district, terrain } from "../render/map";
test("normal business tax", () => expect(tax(100)).toBeCloseTo(7));
test("weighted housing", () =>
  expect(happiness([100, 0, 0, 0, 0, 0, 0, 0])).toBe(15));
test("soi saturates", () => {
  expect(remainingCapacity(100)).toBe(300);
  expect(remainingCapacity(401)).toBe(0);
});
test("clock", () => {
  expect(advance(4, 0)).toBe(4);
  expect(advance(4, 3)).toBeCloseTo(4.075);
});
test("districts and coast", () => {
  expect(district(0, 0)).toBe(12);
  expect(district(119, 119)).toBe(24);
  expect(terrain(42, 101)).toBe("island");
  expect(terrain(0, 0)).toBe("river");
});
