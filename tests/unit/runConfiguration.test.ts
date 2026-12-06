import { mountGame } from "../../src/core/mountGame";
import { describe, expect, it } from "vitest";
import {
  mvpDefinition,
  mvpRun,
  RunConfiguration,
  type RunDefinition,
} from "../../src/content/runConfiguration";
import { Combat, resolveShot } from "../../src/combat/combat";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";
import { SurvivalEncounter } from "../../src/simulation/survivalEncounter";

const dt = 1 / 60;
function alternate(): RunDefinition {
  const [enemy] = mvpDefinition.enemies;
  return {
    ...mvpDefinition,
    map: {
      ...mvpDefinition.map,
      id: "fixture",
      name: "Fixture",
      half: 10,
      spawn: { x: 0, z: 1 },
      solids: [],
      enemySpawns: [{ x: 5.25, z: 1.25 }],
    },
    weapon: {
      ...mvpDefinition.weapon,
      damage: 42,
      capacity: 3,
      reserve: 9,
      reserveCapacity: 20,
      range: 8,
    },
    enemies: [
      { ...enemy, health: 40 },
      { ...enemy, id: "fixture-heavy", radius: 0.6, health: 80 },
    ],
    waves: [
      {
        id: "test-1",
        groups: [{ enemyId: enemy.id, count: 1 }],
        maxAlive: 1,
        firstSpawnTicks: 0,
        intervalTicks: 5,
      },
      {
        id: "test-2",
        groups: [
          { enemyId: "fixture-heavy", count: 1 },
          { enemyId: enemy.id, count: 1 },
        ],
        maxAlive: 1,
        firstSpawnTicks: 1,
        intervalTicks: 2,
      },
    ],
    difficulty: { id: "fixture", enemyDamageScale: 2 },
    economy: {
      ...mvpDefinition.economy,
      reward: 9,
      damagePrice: 4,
      damageIncrease: 3,
    },
  };
}
describe("validated run configuration", () => {
  it("preserves the default spawn schedule, economy and pool sizes", () => {
    expect(mvpRun.waves.map((w) => w.schedule.length)).toEqual([2, 4, 6]);
    expect(
      mvpRun.waves.map((w) => [w.firstSpawnTicks, w.intervalTicks]),
    ).toEqual([
      [0, 240],
      [1, 120],
      [1, 120],
    ]);
    expect([mvpRun.enemyCapacity, mvpRun.pickupCapacity]).toEqual([6, 12]);
    expect(mvpRun.waves[2].schedule[0].grid).toBe(
      mvpRun.waves[0].schedule[0].grid,
    );
    expect(mvpRun.economy).toMatchObject({
      reward: 5,
      damageLevels: 2,
      emergencyRounds: 6,
    });
  });
  it("validates references, identifiers, spawn geometry, numerical values and pool bounds", () => {
    const d = alternate(),
      w = d.waves[0],
      enemy = d.enemies[0];
    for (const bad of [
      { ...d, map: { ...d.map, half: 10.1 } },
      { ...d, map: { ...d.map, half: -10 } },
      { ...d, map: { ...d.map, spawn: { x: 11, z: 1 } } },
      { ...d, map: { ...d.map, enemySpawns: [{ x: 2, z: 1 }] } },
      {
        ...d,
        map: {
          ...d.map,
          solids: [
            {
              id: "wall",
              kind: "wall" as const,
              x: 5.25,
              z: 1.25,
              height: 2,
              width: 1,
              depth: 1,
            },
          ],
        },
      },
      { ...d, enemies: [enemy, enemy] },
      { ...d, enemies: [{ ...enemy, health: NaN }] },
      { ...d, waves: [] },
      { ...d, waves: [w, w] },
      { ...d, waves: [{ ...w, groups: [{ enemyId: "unknown", count: 1 }] }] },
      { ...d, waves: [{ ...w, groups: [{ enemyId: enemy.id, count: 65 }] }] },
      { ...d, waves: [{ ...w, maxAlive: 2 }] },
      { ...d, weapon: { ...d.weapon, reserve: 21 } },
      { ...d, economy: { ...d.economy, ammoPrice: -2 } },
      { ...d, difficulty: { id: "invalid", enemyDamageScale: Infinity } },
    ])
      expect(() => new RunConfiguration(bad)).toThrow();
  });
  it("copies immutable inputs and separates clearance profiles on one layout", () => {
    const d = alternate(),
      c = new RunConfiguration(d);
    Object.assign(d.map.spawn, { z: 7 });
    Object.assign(d.weapon, { damage: 999 });
    Object.assign(d.enemies[0], { health: 999 });
    const [heavy, light] = c.waves[1].schedule;
    expect([c.map.spawn.z, c.weapon.damage, light.definition.health]).toEqual([
      1, 42, 40,
    ]);
    expect(Object.isFrozen(c.map.solids)).toBe(true);
    expect(heavy.grid.layout).toBe(c.map);
    expect(light.grid.layout).toBe(c.map);
    expect(heavy.grid).not.toBe(light.grid);
    expect(heavy.grid.radius).toBe(0.6);
    expect(light.grid.size).toBe(40);
    expect(light.grid.index({ x: 10.1, z: 0 })).toBe(-1);
    expect(heavy.damage).toBe(30);
    expect(light.grid).toBe(c.waves[0].schedule[0].grid);
  });
  it("uses selected range, boundaries, cover and weapon inventory", () => {
    const d = alternate();
    const c = new RunConfiguration({
      ...d,
      map: {
        ...d.map,
        solids: [
          {
            id: "wall",
            kind: "wall",
            x: 2,
            z: 1,
            height: 1,
            width: 1,
            depth: 1,
          },
        ],
      },
    });
    const target = { id: "enemy", x: 4, z: 1, health: 100, radius: 0.4 };
    expect(
      resolveShot(c.map.spawn, target, target, c.map, c.weapon),
    ).toMatchObject({ kind: "cover", endX: 1.5 });
    expect(
      resolveShot(c.map.spawn, { x: -1, z: 1 }, [], c.map, c.weapon),
    ).toMatchObject({ kind: "miss", endX: -8 });
    expect(
      resolveShot({ x: -9, z: 1 }, { x: -10, z: 1 }, [], c.map, c.weapon),
    ).toMatchObject({ kind: "miss", endX: -10 });
    const combat = new Combat(target, c.weapon, new RunConfiguration(d).map);
    combat.step(dt, d.map.spawn, target);
    expect(combat.state).toMatchObject({ magazine: 2, reserve: 9, health: 58 });
    combat.supply(200);
    expect(combat.state.reserve).toBe(20);
    expect(new Combat([], c.weapon, c.map).state.reserve).toBe(9);
  });
  it("plays an alternate two-wave run with mixed enemy profiles, custom shop and restart", () => {
    const c = new RunConfiguration(alternate());
    const sim = new PlayerWorldSimulation(dt, c),
      initial = sim.player;
    const seen = new Set<string>();
    let upgraded = false,
      heavy = false,
      waveShop = false;
    for (let i = 0; i < 3000 && sim.player.run.state !== "victory"; i++) {
      const p = sim.player;
      const live = p.enemies.filter((e) => e.health > 0);
      expect(live.length).toBeLessThanOrEqual(1);
      live.forEach((e) => seen.add(e.id));
      heavy ||= live.some((e) => e.radius === 0.6 && e.maxHealth === 80);
      const inShop = p.run.state === "intermission";
      if (inShop && !p.run.damageLevel) {
        expect(p.run.currency).toBe(9);
        waveShop = true;
      }
      const shop = inShop ? (p.run.damageLevel ? "next" : "damage") : undefined;
      const fire = live.find((e) => Math.hypot(e.x - p.x, e.z - p.z) < 1.2);
      sim.step({
        right: 0,
        forward: 0,
        sprint: false,
        fire,
        reload: !p.combat.magazine,
        shop,
      });
      upgraded ||= sim.player.combat.shot?.damage === 45;
    }
    expect(waveShop && heavy && upgraded).toBe(true);
    expect(seen.size).toBe(3);
    expect(sim.player.run).toMatchObject({
      wave: 2,
      state: "victory",
      eliminated: 3,
      currency: 23,
      damageLevel: 1,
    });
    expect([c.enemyCapacity, c.pickupCapacity]).toEqual([2, 3]);
    sim.reset();
    expect(sim.player).toEqual(initial);
    expect(sim.configuration).toBe(c);
  });
  it("honors a delayed first spawn and different profiles share only compatible grids", () => {
    const d = alternate();
    const c = new RunConfiguration({
      ...d,
      waves: [{ ...d.waves[1], firstSpawnTicks: 3 }],
    });
    const run = new SurvivalEncounter(c);
    expect(run.enemies).toHaveLength(0);
    for (let i = 0; i < 2; i++) run.advance(c.map.spawn, 0.4, dt);
    expect(run.pending).toBe(2);
    run.advance(c.map.spawn, 0.4, dt);
    expect(run.enemies[0].snapshot).toMatchObject({
      maxHealth: 80,
      radius: 0.6,
    });
  });
});

it("rejects sparse and malformed nested definitions with configuration errors", () => {
  const d = alternate();
  const wave = d.waves[0];
  expect(() => new RunConfiguration({ ...d, waves: new Array(1) })).toThrow(
    "Invalid wave count",
  );
  expect(
    () =>
      new RunConfiguration({
        ...d,
        waves: [{ ...wave, groups: new Array(1) }],
      }),
  ).toThrow("Invalid or duplicate wave");
  expect(() => new RunConfiguration({ ...d, weapon: undefined! })).toThrow(
    "Invalid weapon definition",
  );
  expect(
    () =>
      new RunConfiguration({
        ...d,
        enemies: [{ ...d.enemies[0], id: undefined! }],
      }),
  ).toThrow("Invalid or duplicate enemy");
  expect(
    () =>
      new RunConfiguration({ ...d, map: { ...d.map, solids: new Array(1) } }),
  ).toThrow("Invalid map definition");
  expect(
    () =>
      new RunConfiguration({
        ...d,
        map: {
          ...d.map,
          enemySpawns: [d.map.enemySpawns[0], d.map.enemySpawns[0]],
        },
      }),
  ).toThrow("Duplicate enemy spawn");
  const other = {
    ...d,
    map: { ...d.map, half: 16, cellSize: 0.0625 },
    enemies: Array.from({ length: 5 }, (_, i) => ({
      ...d.enemies[0],
      id: "profile-" + i,
      radius: 0.3 + i * 0.05,
    })),
  };
  expect(() => new RunConfiguration(other)).toThrow(
    "Invalid navigation capacity",
  );
  expect(() => mountGame({} as HTMLElement, { ...mvpRun })).toThrow(
    "Expected a validated run configuration",
  );
});

it("isolates simultaneous runs while sharing only immutable definitions and grids", () => {
  const d = alternate();
  const c = new RunConfiguration(d);
  const a = new PlayerWorldSimulation(dt, c),
    b = new PlayerWorldSimulation(dt, c);
  const before = b.player;
  const target = a.player.enemies[0];
  a.step({ right: 0, forward: 0, sprint: false, fire: target });
  expect(a.player.enemies[0].health).toBe(0);
  expect(a.player.combat.magazine).toBe(c.weapon.capacity - 1);
  expect(c.waves[0].schedule[0].definition.health).toBe(40);
  expect(c.weapon.damage).toBe(42);
  expect(b.player).toEqual(before);
  a.reset();
  expect(a.player).toEqual(before);
  const other = new RunConfiguration({ ...d, map: { ...d.map, half: 12 } });
  expect(other.waves[0].schedule[0].grid).not.toBe(c.waves[0].schedule[0].grid);
  expect(other.waves[0].schedule[0].grid.size).toBe(48);
});

it("applies configured contact damage once and completes a one-wave run through combat", () => {
  const d = alternate();
  const c = new RunConfiguration({ ...d, waves: [d.waves[0]] });
  const sim = new PlayerWorldSimulation(dt, c);
  for (let i = 0; i < 600 && sim.player.health === 100; i++) sim.step();
  expect(sim.player.health).toBe(70);
  sim.step({
    right: 0,
    forward: 0,
    sprint: false,
    fire: sim.player.enemies[0],
  });
  expect(sim.player.run).toMatchObject({
    state: "victory",
    wave: 1,
    eliminated: 1,
  });
  sim.reset();
  expect(sim.player.run).toMatchObject({
    state: "active",
    wave: 1,
    eliminated: 0,
  });
});
