import { expect, it } from "vitest";
import {
  PlayerWorldSimulation,
  config,
} from "../../src/simulation/playerWorldSimulation";
import { move, yard, validateWorld } from "../../src/world/salvageYard";
const box = {
  id: "test",
  x: 0,
  z: 0,
  width: 2,
  depth: 2,
  height: 1,
  kind: "crate" as const,
};
const dt = 1 / 60;
it.each([
  [1, 0, 1, -1],
  [0, 1, -1, -1],
  [-1, 0, -1, 1],
  [0, -1, 1, 1],
  [1, 1, 0, -1],
])(
  "maps %i right and %i forward onto the camera plane",
  (right, forward, x, z) => {
    const sim = new PlayerWorldSimulation(dt);
    sim.step({ right, forward, sprint: false });
    expect(Math.sign(sim.player.x)).toBe(x);
    expect(Math.sign(sim.player.z)).toBe(z);
    expect(Math.hypot(sim.player.x, sim.player.z)).toBeCloseTo(4 * dt);
  },
);
it("isolates snapshots and preserves facing for invalid, absent and coincident aim", () => {
  const sim = new PlayerWorldSimulation(dt);
  const cmd = { right: NaN, forward: Infinity, sprint: true };
  sim.step({ ...cmd, aim: { x: 1, z: 0 } });
  for (const aim of [undefined, { x: 0, z: 0 }, { x: NaN, z: 2 }])
    sim.step({ ...cmd, aim });
  Object.assign(sim.player, { health: -9 });
  expect(sim.player).toMatchObject({
    x: 0,
    z: 0,
    facing: Math.PI / 2,
    health: 100,
    stamina: 100,
  });
});
it("uses sprint speed, exhausts, delays regeneration and requires release to sprint again", () => {
  const sim = new PlayerWorldSimulation(dt);
  for (let i = 0; i < 300; i++) {
    const sign = i % 2 ? 1 : -1;
    sim.step({ right: sign, forward: sign, sprint: true });
    if (!i) expect(sim.player.z).toBeCloseTo(6.5 * dt);
  }
  expect(sim.player.stamina).toBe(0);
  for (let i = 0; i < 60; i++) sim.step({ right: 1, forward: 0, sprint: true });
  expect(sim.player.stamina).toBe(0);
  for (let i = 0; i < 60; i++) sim.step({ right: 0, forward: 0, sprint: true });
  expect(sim.player.stamina).toBeCloseTo(15);
  sim.step({ right: 1, forward: 0, sprint: true });
  expect(sim.player.sprinting).toBe(false);
  sim.step();
  // Step away from the approaching Pursuer so the sprint is unobstructed.
  sim.step({ right: -1, forward: 0, sprint: true });
  expect(sim.player.sprinting).toBe(true);
  // Eliminate the Pursuer so defeat cannot freeze this regeneration check.
  for (let i = 0; i < 600; i++)
    sim.step({
      right: 0,
      forward: 0,
      sprint: false,
      fire: i % 15 === 0 ? sim.player.enemy : undefined,
    });
  expect(sim.player.stamina).toBe(100);
  sim.reset();
  expect(sim.player).toEqual(new PlayerWorldSimulation(dt).player);
});
it("stops at the sorting rail and charges only for actual motion", () => {
  const sim = new PlayerWorldSimulation(dt);
  for (let i = 0; i < 150; i++)
    sim.step({ right: 1, forward: -1, sprint: true });
  expect(sim.player.x).toBeCloseTo(4.1);
  expect(sim.player.sprinting).toBe(false);
  expect(sim.player.stamina).toBe(100);
});
it.each([
  [3, 0, -9, 0, 1.4, 0],
  [-3, 0, 9, 0, -1.4, 0],
  [0, 3, 0, -9, 0, 1.4],
  [0, -3, 0, 9, 0, -1.4],
  [3, 0, -9, 0.5, 1.4, 0.5],
  [3, 1.4, -9, 0, -6, 1.4],
])("sweeps from %i,%i and slides at contact", (x, z, dx, dz, endX, endZ) => {
  const result = move({ x, z }, dx, dz, 0.4, 20, [box]);
  expect(result.x).toBeCloseTo(endX);
  expect(result.z).toBeCloseTo(endZ);
});
it("clips to circular corners, thin barriers and boundary corners", () => {
  const p = move({ x: 3, z: 1.2 }, -100, 0, 0.4, 20, [box]);
  expect(Math.hypot(p.x - 1, p.z - 1)).toBeCloseTo(0.4);
  expect(
    move({ x: -5, z: 0 }, 100, 0, 0.4, 20, [{ ...box, width: 0.01 }]).x,
  ).toBeCloseTo(-0.405);
  expect(move({ x: 0, z: 0 }, 100, 100, 0.4, 20, [])).toEqual({
    x: 19.6,
    z: 19.6,
  });
});
it("validates map extents, IDs, positive dimensions and spawn clearance", () => {
  expect(() => validateWorld(yard, config.radius)).not.toThrow();
  for (const solids of [
    [box],
    [{ ...box, width: 0 }],
    [{ ...box, x: 24 }],
    [
      { ...box, x: 5 },
      { ...box, x: 7 },
    ],
  ]) {
    expect(() => validateWorld({ ...yard, solids }, 0.4)).toThrow();
  }
});
it("preserves clearance and order independence over successive large sweeps", () => {
  let pos = { x: 0, z: 0 };
  const reversed = [...yard.solids].reverse();
  for (let i = 1; i <= 450; i++) {
    const dx = 31 * Math.sin(i * 1.73),
      dz = 27 * Math.cos(i * 2.37);
    const next = move(pos, dx, dz, 0.4, yard.half, yard.solids);
    expect(move(pos, dx, dz, 0.4, yard.half, reversed)).toEqual(next);
    expect(Math.max(Math.abs(next.x), Math.abs(next.z))).toBeLessThanOrEqual(
      19.6,
    );
    for (const s of yard.solids) {
      const x = Math.max(0, Math.abs(next.x - s.x) - s.width / 2),
        z = Math.max(0, Math.abs(next.z - s.z) - s.depth / 2);
      expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(0.4 - 1e-10);
    }
    pos = next;
  }
});
