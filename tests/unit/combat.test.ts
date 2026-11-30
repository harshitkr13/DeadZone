import { expect, it } from "vitest";
import { Combat, resolveShot, weapon } from "../../src/combat/combat";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";
import { FixedStepClock } from "../../src/core/fixedStepClock";
const target = { id: "fixture", x: 0, z: -3, radius: 0.55, health: 100 };
const origin = { x: 0, z: 0 },
  dt = 1 / 60;
it("selects the nearest contact and terminates misses at the perimeter or range", () => {
  expect(resolveShot(origin, target, target)).toMatchObject({
    kind: "target",
    endZ: -2.45,
  });
  expect(resolveShot({ x: -10, z: -3 }, target, target)).toMatchObject({
    kind: "cover",
    endX: -9,
  });
  expect(resolveShot({ x: 0, z: 3 }, { x: 0, z: 4 }, target)).toMatchObject({
    kind: "miss",
    endZ: 20,
  });
  expect(
    resolveShot({ x: -19, z: 16 }, { x: 19, z: 16 }, target),
  ).toMatchObject({
    kind: "miss",
    endX: 6,
  });
  expect(
    resolveShot({ x: target.radius, z: 0 }, { x: target.radius, z: -6 }, target)
      ?.kind,
  ).toBe("target");
  for (const aim of [origin, { x: Infinity, z: 0 }, { x: NaN, z: 0 }])
    expect(resolveShot(origin, aim, target)).toBeUndefined();
});
it("applies damage once per accepted press and passes through an eliminated target", () => {
  let c = new Combat({ ...target });

  for (let hit = 1; hit <= 4; hit++) {
    c.step(dt, origin, target);
    expect(c.state).toMatchObject({
      magazine: 12 - hit,
      health: 100 - 25 * hit,
      shot: { id: hit, eliminated: hit === 4, damage: 25 },
    });
    for (let i = 0; i < 14; i++) c.step(dt, origin, target);
  }
  c.step(dt, origin, target);
  expect(c.state).toMatchObject({
    magazine: 7,
    health: 0,
    shot: { id: 5, kind: "cover", damage: 0, eliminated: false },
  });
  c = new Combat({ ...target });
  expect(c.state).toMatchObject({
    magazine: 12,
    reserve: 60,
    health: 100,
    reload: 0,
    cooldown: 0,
    flash: 0,
    shot: undefined,
  });
});
it("prioritizes a valid reload and transfers ammunition once on its completion tick", () => {
  const c = new Combat({ ...target });
  c.step(dt, origin, undefined, true);
  expect(c.state.reload).toBe(0);
  c.step(dt, origin, target);
  c.step(dt, origin, target, true);
  for (let i = 0; i < 89; i++) c.step(dt, origin, target, true);
  expect(c.state).toMatchObject({ magazine: 11, reserve: 60, health: 75 });
  expect(c.state.reload).toBeCloseTo(dt);
  c.step(dt, origin);
  expect(c.state).toMatchObject({
    magazine: 12,
    reserve: 59,
    reload: 0,
    flash: 0,
  });
});
it("conserves all rounds across partial reserve, empty and repeated reloads", () => {
  const c = new Combat({ ...target });
  for (let n = 0; n < 72; n++) {
    if (c.state.magazine === 0) {
      c.step(dt, origin, undefined, true);
      for (let t = 0; t < 90; t++) c.step(dt, origin);
    }
    c.step(dt, origin, { x: 1, z: 1 });
    for (let t = 0; t < 15; t++) c.step(dt, origin);
    if (n === 0) {
      c.step(dt, origin, undefined, true);
      for (let t = 0; t < 90; t++) c.step(dt, origin);
    }
    expect(c.state.magazine + c.state.reserve).toBe(71 - n);
  }
  c.step(dt, origin, target, true);
  expect(c.state).toMatchObject({
    reload: 0,
    magazine: 0,
    reserve: 0,
    shot: { id: 72 },
  });
});
it.each([30, 60, 120])(
  "enforces the same cooldown at %i rendered FPS",
  (fps) => {
    const clock = new FixedStepClock(),
      sim = new PlayerWorldSimulation(dt);
    for (let i = 0; i <= fps; i++) {
      const steps = clock.advance((1000 * i) / fps);
      for (let j = 0; j < steps; j++)
        sim.step({ right: 0, forward: 0, sprint: false, fire: target });
    }
    expect(sim.player.combat.magazine).toBe(weapon.capacity - 4);
  },
);
it("includes oblique tangency without accepting a nearby clear miss", () => {
  const x = Math.cos(0.2),
    z = Math.sin(0.2);
  function graze(offset: number) {
    const start = { x: -2 * x - offset * z, z: target.z - 2 * z + offset * x };
    return resolveShot(start, { x: start.x + x, z: start.z + z }, target);
  }
  expect(graze(target.radius)?.kind).toBe("target");
  expect(graze(target.radius + 1e-8)?.kind).not.toBe("target");
});
it("allows a fresh shot on the tick completing a partial reload", () => {
  const c = new Combat({ ...target });
  c.step(dt, origin, target);
  c.step(dt, origin, target, true);
  for (let i = 0; i < 89; i++) c.step(dt, origin, target);
  c.step(dt, origin, target);
  expect(c.state).toMatchObject({
    magazine: 11,
    reserve: 59,
    health: 50,
    reload: 0,
    shot: { id: 2 },
  });
});
