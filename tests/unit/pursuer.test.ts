import { describe, expect, it } from "vitest";
import { NavigationGrid } from "../../src/enemy/navigation";
import { Pursuer, tuning } from "../../src/enemy/pursuer";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";
import { FixedStepClock } from "../../src/core/fixedStepClock";
import { move, yard, type Solid } from "../../src/world/salvageYard";
const dt = 1 / 60;
const wall: Solid = {
  id: "wall",
  kind: "wall",
  x: 0,
  z: 0,
  width: 1,
  depth: 3,
  height: 1,
};
describe("four-neighbor navigation", () => {
  it("agrees with breadth-first distances on a small grid with mixed obstacles", () => {
    const grid = new NavigationGrid(
      {
        half: 3.5,
        solids: [wall, { ...wall, id: "thin", x: 2, z: 1, width: 0.02 }],
      },
      1,
      0.1,
    );
    const cells = Array.from({ length: grid.size ** 2 }, (_, id) =>
      grid.center(id),
    );
    for (const start of [0, 5, 14, 42, 48]) {
      expect(grid.walkable(start)).toBe(true);
      const distances = new Map([[start, 0]]);
      const queue = [start];
      for (const id of queue) {
        for (const [neighbor, point] of cells.entries()) {
          if (!grid.walkable(neighbor) || distances.has(neighbor)) continue;
          if (
            Math.abs(point.x - cells[id].x) +
              Math.abs(point.z - cells[id].z) !==
            1
          )
            continue;
          distances.set(neighbor, distances.get(id)! + 1);
          queue.push(neighbor);
        }
      }
      for (const [goal, distance] of distances) {
        const result = grid.route(start, goal);
        expect(result.status).toBe("found");
        expect(result.path).toHaveLength(distance);
        expect(result.path.at(-1) ?? cells[start]).toEqual(cells[goal]);
      }
    }
  });

  it("allows the world solver to complete every open cardinal transition", () => {
    const grid = new NavigationGrid(yard, tuning.cell, tuning.radius);
    const last = grid.size ** 2 - 1;
    expect(grid.index({ x: -yard.half, z: -yard.half })).toBe(0);
    expect(grid.index({ x: yard.half, z: yard.half })).toBe(last);
    expect(grid.index({ x: yard.half + 0.01, z: 0 })).toBe(-1);
    expect(grid.walkable(0)).toBe(false);
    expect(grid.walkable(last)).toBe(false);
    let checked = 0;
    for (let id = 0; id <= last; id++) {
      const start = grid.center(id);
      expect(grid.index(start)).toBe(id);
      if (!grid.walkable(id)) continue;
      for (const [dx, dz] of [
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ]) {
        const end = { x: start.x + dx, z: start.z + dz };
        if (!grid.walkable(grid.index(end))) continue;
        const actual = move(
          start,
          dx,
          dz,
          tuning.radius,
          yard.half,
          yard.solids,
        );
        if (actual.x !== end.x || actual.z !== end.z)
          expect(actual, `clipped transition from cell ${id}`).toEqual(end);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(20_000);
  });
  it("finds a repeatable shortest detour and rejects invalid cells", () => {
    const g = new NavigationGrid({ half: 3.5, solids: [wall] }, 1, 0.1);
    const a = g.index({ x: -2, z: 0 }),
      b = g.index({ x: 2, z: 0 });
    const result = g.route(a, b);
    expect(result.status).toBe("found");
    expect(result.path.length).toBe(10);
    expect(result).toEqual(g.route(a, b));
    expect(result.expanded).toBeLessThanOrEqual(49);
    let prev = g.center(a);
    for (const p of result.path) {
      expect(Math.hypot(p.x - prev.x, p.z - prev.z)).toBe(1);
      expect(g.walkable(g.index(p))).toBe(true);
      prev = p;
    }
    expect(g.route(a, a)).toMatchObject({ status: "found", path: [] });
    expect(g.index({ x: NaN, z: 0 })).toBe(-1);
    expect(g.route(-1, b).status).toBe("unreachable");
    expect(g.route(g.index({ x: 0, z: 0 }), b).status).toBe("unreachable");
    expect(() => new NavigationGrid(yard, 0, 0.4)).toThrow();
  });
  it("returns only reachable fallback points for blocked or disconnected goals", () => {
    const g = new NavigationGrid(
      { half: 3.5, solids: [{ ...wall, depth: 7 }] },
      1,
      0.1,
    );
    const start = g.index({ x: -3, z: 0 });
    for (const x of [0, 3]) {
      const r = g.route(start, g.index({ x, z: 0 }));
      expect(r.status).toBe("fallback");
      expect(r.path.length).toBeGreaterThan(0);
      expect(r.path.every((p) => p.x < 0)).toBe(true);
    }
  });
});
it("detours around the rail without penetrating it and rechecks attacks at the exact boundary", () => {
  const sim = new PlayerWorldSimulation(dt);
  let detour = false;
  for (let i = 0; i < 600 && sim.player.enemy.mode === "chase"; i++) {
    sim.step();
    const e = sim.player.enemy;
    detour ||= e.z < -1.9 || e.z > 5.9;
    for (const s of yard.solids)
      expect(
        Math.hypot(
          Math.max(0, Math.abs(e.x - s.x) - s.width / 2),
          Math.max(0, Math.abs(e.z - s.z) - s.depth / 2),
        ),
      ).toBeGreaterThanOrEqual(0.4 - 1e-10);
  }
  expect(detour).toBe(true);
  expect(sim.player.enemy.mode).toBe("windup");
  for (let i = 0; i < 29; i++) sim.step();
  expect(sim.player.health).toBe(100);
  sim.step();
  expect(sim.player.health).toBe(85);
  for (let i = 0; i < 47; i++) sim.step();
  expect(sim.player.health).toBe(85);
  expect(sim.player.enemy.mode).toBe("recovery");
  sim.step();
  expect(sim.player.enemy).toMatchObject({
    mode: "windup",
    timer: tuning.windup,
  });
  for (let i = 0; i < 800; i++) sim.step();
  expect(sim.player.health).toBe(0);
  const end = sim.player;
  sim.step({ right: 1, forward: 1, sprint: true, fire: end.enemy });
  expect(sim.player).toEqual(end);
  sim.reset();
  expect(sim.player.health).toBe(100);
  expect(sim.player.enemy.mode).toBe("chase");
});
it.each(["flash", "reload"] as const)(
  "clears active %s on defeat while retaining the immutable shot record",
  (effect) => {
    const sim = new PlayerWorldSimulation(dt);
    const initial = sim.player;
    for (let i = 0; i < 1000 && sim.player.health > 10; i++) sim.step();
    expect(sim.player.health).toBe(10);
    const miss = { right: 0, forward: 0, sprint: false, fire: { x: -1, z: 0 } };
    if (effect === "reload") sim.step(miss);
    for (let i = 0; i < 100; i++) {
      const { enemy } = sim.player;
      if (enemy.mode === "windup" && enemy.timer <= dt + 1e-9) break;
      sim.step();
    }
    expect(sim.player.enemy.mode).toBe("windup");
    sim.step(
      effect === "reload" ? { ...miss, fire: undefined, reload: true } : miss,
    );
    const end = sim.player;
    expect(end.health).toBe(0);
    expect(end.combat).toMatchObject({
      magazine: 11,
      reserve: 60,
      flash: 0,
      reload: 0,
    });
    expect(end.combat.shot?.id).toBe(1);
    expect(Object.isFrozen(end.combat.shot)).toBe(true);
    sim.step(miss);
    expect(sim.player).toEqual(end);
    sim.reset();
    expect(sim.player).toEqual(initial);
  },
);
it("a player can evade a pending strike and thin cover blocks resolution", () => {
  const e = new Pursuer();
  e.x = -4.41;
  e.z = -9.94;
  e.step(dt, { x: -5.41, z: -9.94 }, 0.4);
  for (let i = 0; i < 30; i++)
    expect(e.step(dt, { x: -3.57, z: -9.09 }, 0.4)).toBe(0);
  expect(e.mode).toBe("recovery");
  const sim = new PlayerWorldSimulation(dt);
  while (sim.player.enemy.mode === "chase" && sim.ticks < 600) sim.step();
  for (let i = 0; i < 30; i++)
    sim.step({ right: -1, forward: 0, sprint: true });
  expect(sim.player.health).toBe(100);
});
it("a lethal shot cancels a due strike, eliminates once, and leaves its endpoint intact", () => {
  const sim = new PlayerWorldSimulation(dt);
  for (let i = 0; i < 15; i++) sim.step(); // rail occludes spawn
  sim.step({ right: 0, forward: 0, sprint: false, fire: sim.player.enemy });
  expect(sim.player.enemy.health).toBe(100);
  while (sim.player.enemy.mode === "chase" && sim.ticks < 600) sim.step();
  const fire = () =>
    sim.step({ right: 0, forward: 0, sprint: false, fire: sim.player.enemy });
  fire();
  const first = sim.player.combat.shot!;
  for (let i = 0; i < 14; i++) sim.step();
  fire();
  for (let i = 0; i < 14; i++) sim.step();
  fire();
  while (sim.player.enemy.mode !== "windup" && sim.ticks < 800) sim.step();
  for (let i = 0; i < 29; i++) sim.step();
  const hp = sim.player.health;
  fire();
  expect(sim.player.enemy.mode).toBe("dead");
  expect(sim.player.health).toBe(hp);
  expect(sim.player.combat.shot?.eliminated).toBe(true);
  expect(first.damage).toBe(25);
  expect(Object.isFrozen(first)).toBe(true);
  const location = sim.player.enemy;
  for (let i = 0; i < 60; i++) sim.step();
  expect(sim.player.enemy).toEqual(location);
  sim.reset();
  expect(sim.player.combat).toMatchObject({
    health: 100,
    magazine: 12,
    reserve: 60,
    shot: undefined,
  });
});
it("produces the same pursuit at ordinary presentation rates", () => {
  const states = [30, 60, 120].map((fps) => {
    const sim = new PlayerWorldSimulation(dt),
      clock = new FixedStepClock();
    for (let i = 0; i <= fps; i++)
      for (let n = clock.advance((i * 1000) / fps); n > 0; n--) sim.step();
    return sim.player.enemy;
  });
  expect(states[0]).toEqual(states[1]);
  expect(states[1]).toEqual(states[2]);
  expect(states[0].searches).toBeLessThanOrEqual(1 / tuning.refresh);
});
it("bounds replanning and resumes pursuit after the goal moves out of a blocked cell", () => {
  const e = new Pursuer(),
    blocked = { x: 5, z: 2 };
  for (let i = 0; i < 180; i++) e.step(dt, blocked, 0.4);
  const before = e.snapshot;
  expect(before.searches).toBeLessThanOrEqual(12);
  for (let i = 0; i < 400 && e.mode === "chase"; i++)
    e.step(dt, { x: 0, z: 0 }, 0.4);
  expect(e.mode).toBe("windup");
  expect(e.searches).toBeGreaterThan(before.searches);
});
it("spaces search starts by at least 15 fixed ticks as the goal changes rapidly", () => {
  const enemy = new Pursuer();
  const grid = new NavigationGrid(yard, tuning.cell, tuning.radius);
  expect(grid.walkable(grid.index(enemy))).toBe(true);
  expect(
    Math.hypot(enemy.x - yard.spawn.x, enemy.z - yard.spawn.z),
  ).toBeGreaterThan(0.8);
  let lastSearch = -15;
  for (let tick = 0; tick < 240; tick++) {
    const before = enemy.snapshot;
    enemy.step(dt, { x: tick % 2 === 0 ? -18 : 18, z: -18 }, 0.4);
    const travel = Math.hypot(enemy.x - before.x, enemy.z - before.z);
    expect(travel).toBeLessThanOrEqual(tuning.speed * dt + 1e-10);
    expect(Math.max(Math.abs(enemy.x), Math.abs(enemy.z))).toBeLessThanOrEqual(
      yard.half - tuning.radius,
    );
    expect(Number.isFinite(enemy.facing)).toBe(true);
    if (enemy.searches !== before.searches) {
      expect(enemy.searches - before.searches).toBe(1);
      expect(tick - lastSearch).toBeGreaterThanOrEqual(15);
      lastSearch = tick;
    }
  }
  expect(enemy.searches).toBeGreaterThan(4);
});
