import { test, expect } from "vitest";
import { shopName, nameSpace } from "./shopnames";

test("there are well over 100,000 possible independent names", () => {
  expect(nameSpace).toBeGreaterThan(100000);
});
test("names are stable and neighbouring shops rarely share one", () => {
  expect(shopName(3, 4)).toEqual(shopName(3, 4));
  const seen = new Map<string, number>();
  let shops = 0;
  for (let x = 0; x < 60; x++)
    for (let z = 0; z < 60; z++) {
      const n = shopName(x, z);
      if (n.chain) continue;
      shops++;
      seen.set(n.name, (seen.get(n.name) ?? 0) + 1);
    }
  expect(shops).toBeGreaterThan(3000);
  expect(shops - seen.size).toBeLessThan(shops * 0.05);
});
test("chain shops share a name in every branch", () => {
  const chains = new Set<string>();
  for (let x = 0; x < 40; x++) for (let z = 0; z < 40; z++) if (shopName(x, z).chain) chains.add(shopName(x, z).name);
  expect([...chains].length).toBe(2);
});
