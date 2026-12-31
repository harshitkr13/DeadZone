import { createHash } from "node:crypto";
import { expect, test } from "vitest";
import { NavigationGrid } from "../../src/enemy/navigation";

test("reused search storage preserves the baseline paths across mixed queries", () => {
  const solids = [
    { x: 0, z: 0, width: 4, depth: 6 },
    { x: 7, z: 3, width: 2, depth: 16 },
    { x: -5, z: -6, width: 8, depth: 2 },
  ].map((solid, index) => ({
    ...solid,
    id: String(index),
    height: 2,
    kind: "wall" as const,
  }));
  const grid = new NavigationGrid({ half: 22, solids }, 0.5, 0.9);
  const open = Array.from(
    { length: grid.size ** 2 },
    (_, index) => index,
  ).filter((index) => grid.walkable(index));
  const blocked = grid.index(solids[0]);
  const routes = Array.from({ length: 450 }, (_, index) =>
    grid.route(
      open[(index * 997) % open.length],
      index % 3 === 0 ? blocked : open[(index * 719 + 73) % open.length],
    ),
  );
  // Generated from the approved Phase 09A implementation before scratch reuse.
  const baseline =
    "7d7fd7f64d67f150c252a07557f1468472565b0c46a8bb00b9bf8b3fb46aa6f6";
  expect(
    createHash("sha256").update(JSON.stringify(routes)).digest("hex"),
  ).toBe(baseline);
  expect(routes.some((route) => route.status === "fallback")).toBe(true);
  expect(routes.some((route) => route.status === "found")).toBe(true);
});
