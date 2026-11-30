import {
  mvpDefinition,
  RunConfiguration,
} from "../../src/content/runConfiguration";
import { expect, it } from "vitest";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";
import { Combat } from "../../src/combat/combat";
it("selects the nearest live target and breaks equal-distance ties by stable ID", () => {
  const targets = ["c", "b", "a"].map((id, i) => ({
    id,
    x: 0,
    z: i === 0 ? -4 : -2,
    radius: 0.4,
    health: 100,
  }));
  const combat = new Combat(targets);
  combat.step(1 / 60, { x: 0, z: 0 }, targets[0]);
  expect(targets.map((t) => t.health)).toEqual([100, 100, 75]);
  targets[2].health = 0;
  combat.step(1, { x: 0, z: 0 }, targets[0]);
  expect(targets.map((t) => t.health)).toEqual([100, 75, 0]);
});
it("plays three waves, collects supplies, buys damage and restarts a fresh run", () => {
  const sim = new PlayerWorldSimulation(1 / 60),
    initial = sim.player;
  let maxSearch = 0,
    upgradedHit = false;
  for (let tick = 0; tick < 12000; tick++) {
    const p = sim.player;
    if (p.run.state === "victory") break;
    expect(p.health).toBeGreaterThan(0);
    const live = p.enemies
      .filter((e) => e.health > 0)
      .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    const target = live[0];
    const fire =
      target &&
      Math.hypot(target.x, target.z) <
        (p.run.currency === 0 && p.run.damageLevel === 0 ? 1.22 : 7)
        ? target
        : undefined;
    const shop =
      p.run.state === "intermission"
        ? p.run.damageLevel < 2 && p.run.currency >= 5
          ? "damage"
          : "next"
        : undefined;
    sim.step({
      right: 0,
      forward: 0,
      sprint: false,
      fire,
      reload: !p.combat.magazine,
      shop,
    });
    const after = sim.player;
    const searches = after.enemies.reduce(
      (sum, e) =>
        sum +
        e.searches -
        (p.enemies.find((old) => old.id === e.id)?.searches ?? 0),
      0,
    );
    maxSearch = Math.max(maxSearch, searches);
    upgradedHit ||= (after.combat.shot?.damage ?? 0) > 25;
  }
  expect(sim.player.run).toMatchObject({
    state: "victory",
    wave: 3,
    eliminated: 12,
  });
  expect(upgradedHit).toBe(true);
  expect(maxSearch).toBe(1);
  const end = sim.player;
  sim.step();
  expect(sim.player).toEqual(end);
  sim.reset();
  expect(sim.player).toEqual(initial);
});
import { SurvivalEncounter } from "../../src/simulation/survivalEncounter";
import { Pursuer, grid, tuning } from "../../src/enemy/pursuer";

it("defers a blocked spawn and gives the released candidate a unique live actor", () => {
  const wave = mvpDefinition.waves[0];
  const encounter = new SurvivalEncounter(
    new RunConfiguration({
      ...mvpDefinition,
      waves: [
        { ...wave, maxAlive: 7, groups: [{ enemyId: "pursuer", count: 7 }] },
      ],
    }),
  );
  encounter.pending = 1;
  const player = { x: 0, z: 0 };
  const points = [
    [7.25, 1.25],
    [-12.25, 6.25],
    [12.25, -8.25],
    [-9.25, -13.25],
    [2.25, 13.25],
    [-14.25, -1.25],
  ];
  encounter.enemies = points.map(
    ([x, z], i) => new Pursuer("block-" + i, { x, z }),
  );
  for (let i = 0; i < 240; i++) encounter.advance(player, 0.4, 0);
  expect(encounter.pending).toBe(1);
  encounter.enemies[1].health = 0;
  for (let i = 0; i < 14; i++) encounter.advance(player, 0.4, 0);
  expect(encounter.pending).toBe(1);
  encounter.advance(player, 0.4, 0);
  expect(encounter.pending).toBe(0);
  const spawned = encounter.enemies.at(-1)!;
  expect(grid.walkable(grid.index(spawned))).toBe(true);
  expect(Math.hypot(spawned.x, spawned.z)).toBeGreaterThanOrEqual(5);
  expect(new Set(encounter.enemies.map((e) => e.id)).size).toBe(7);
  expect(encounter.eliminated).toBe(1);
  expect(encounter.pickups).toHaveLength(1);
  encounter.finish(spawned, 100);
  encounter.finish(spawned, 100);
  expect(encounter.currency).toBe(5);
  expect(encounter.pickups).toHaveLength(0);
});
it("keeps pending waves active and permits only one next-wave transition", () => {
  const encounter = new SurvivalEncounter();
  encounter.enemies[0].health = 0;
  encounter.advance({ x: 0, z: 0 }, 0.4, 1 / 60);
  encounter.finish({ x: 0, z: 0 }, 100);
  expect(encounter.state).toBe("active");
  encounter.nextWave();
  expect(encounter.wave).toBe(1);
  encounter.pending = 0;
  encounter.finish({ x: 0, z: 0 }, 100);
  expect(encounter.state).toBe("intermission");
  encounter.nextWave();
  encounter.nextWave();
  expect(encounter.wave).toBe(2);
  expect(encounter.pending).toBe(4);
  encounter.finish({ x: 0, z: 0 }, 0);
  encounter.nextWave();
  expect(encounter.state).toBe("defeat");
});
it("keeps live pursuers separated and serves each eligible navigator", () => {
  const encounter = new SurvivalEncounter();
  encounter.pending = 0;
  encounter.enemies = [
    new Pursuer("a", { x: 7.25, z: 1.25 }),
    new Pursuer("b", { x: -12.25, z: 6.25 }),
    new Pursuer("c", { x: 12.25, z: -8.25 }),
  ];
  for (let i = 0; i < 360; i++) {
    const old = encounter.enemies.map((e) => e.searches);
    encounter.advance({ x: i % 30 < 15 ? 0 : 1, z: 0 }, 0.4, 1 / 60);
    expect(
      encounter.enemies.reduce((n, e, j) => n + e.searches - old[j], 0),
    ).toBeLessThanOrEqual(1);
    for (const [j, e] of encounter.enemies.entries())
      for (const other of encounter.enemies.slice(j + 1))
        expect(Math.hypot(e.x - other.x, e.z - other.z)).toBeGreaterThanOrEqual(
          2 * tuning.radius - 1e-9,
        );
  }
  expect(encounter.enemies.every((e) => e.searches > 1)).toBe(true);
});
it("rejects out-of-phase purchases and caps paid upgrades without double spending", () => {
  const sim = new PlayerWorldSimulation(1 / 60);
  const command = (shop: "ammo" | "damage" | "next") =>
    sim.step({ right: 0, forward: 0, sprint: false, shop });
  command("damage");
  expect(sim.player.run.damageLevel).toBe(0);
  for (let i = 0; i < 2400 && sim.player.run.state === "active"; i++) {
    const e = sim.player.enemies.find(
      (e) => e.health && Math.hypot(e.x, e.z) <= 1.22,
    );
    sim.step({ right: 0, forward: 0, sprint: false, fire: e });
  }
  expect(sim.player.run).toMatchObject({ state: "intermission", currency: 10 });
  command("damage");
  command("damage");
  command("damage");
  command("ammo");
  expect(sim.player.run).toMatchObject({ currency: 0, damageLevel: 2 });
  command("next");
  command("next");
  expect(sim.player.run.wave).toBe(2);
  sim.reset();
  expect(sim.player.run).toMatchObject({
    wave: 1,
    currency: 0,
    damageLevel: 0,
    pending: 1,
  });
});
it("recovers an exhausted weapon through a visible reload command", () => {
  const sim = new PlayerWorldSimulation(1 / 60);
  const course = [
    [0, 17],
    [17, 17],
    [17, -17],
    [-17, -17],
    [-17, 17],
  ];
  let leg = 0;
  for (let i = 0; i < 4000; i++) {
    const p = sim.player,
      [x, z] = course[leg],
      dx = x - p.x,
      dz = z - p.z;
    if (!p.combat.magazine && !p.combat.reserve) break;
    if (Math.hypot(dx, dz) < 0.5) leg = (leg + 1) % course.length || 1;
    const sx = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) : 0;
    const sz = sx ? 0 : Math.sign(dz);
    sim.step({
      right: sx - sz,
      forward: -sx - sz,
      sprint: false,
      fire: { x: p.x + 1, z: p.z },
      reload: !p.combat.magazine,
    });
  }
  expect(sim.player.health).toBeGreaterThan(0);
  expect(sim.player.combat).toMatchObject({ magazine: 0, reserve: 0 });
  sim.step({ right: 0, forward: 0, sprint: false, reload: true });
  expect(sim.player.combat).toMatchObject({
    magazine: 0,
    reserve: 6,
    reload: 1.5,
  });
  for (let i = 0; i < 90; i++)
    sim.step({ right: 0, forward: 0, sprint: false, reload: true });
  expect(sim.player.combat).toMatchObject({
    magazine: 6,
    reserve: 0,
    reload: 0,
  });
});
it("passes a dead navigator's turn to a survivor and cancels outstanding spawns on defeat", () => {
  const run = new SurvivalEncounter(),
    player = { x: 0, z: 0 };
  run.enemies[0].health = 0;
  const survivor = new Pursuer("other", { x: -12.25, z: 6.25 });
  run.enemies.push(survivor);
  run.advance(player, 0.4, 1 / 60);
  expect(survivor.searches).toBe(1);
  expect(run.eliminated).toBe(1);
  run.finish(player, 0);
  expect(run.pending).toBe(0);
  const held = survivor.snapshot;
  for (let i = 0; i < 250; i++) run.advance(player, 0.4, 1 / 60);
  expect(survivor.snapshot).toEqual(held);
  expect(run.enemies).toHaveLength(2);
});
it("resolves simultaneous strikes independently, including a lethal shot on one attacker", () => {
  const player = { x: 0, z: 0 };
  for (const killed of [false, true]) {
    const run = new SurvivalEncounter();
    run.enemies = [
      new Pursuer("a", { x: 1, z: 0 }),
      new Pursuer("b", { x: -1, z: 0 }),
    ];
    for (const enemy of run.enemies) {
      enemy.mode = "windup";
      enemy.timer = 1 / 60;
    }
    if (killed) {
      run.enemies[0].health = 25;
      new Combat(run.enemies).step(1 / 60, player, run.enemies[0]);
    }
    expect(run.advance(player, 0.4, 1 / 60)).toBe(killed ? 15 : 30);
    expect(run.eliminated).toBe(Number(killed));
    expect(run.advance(player, 0.4, 1 / 60)).toBe(0);
  }
});
it("continues spawning with the player camping a candidate and prioritizes defeat on final clearance", () => {
  const run = new SurvivalEncounter(),
    player = { x: -12.25, z: 6.25 };
  for (let i = 0; i < 240; i++) run.advance(player, 0.4, 1 / 60);
  expect(run.pending).toBe(0);
  expect(
    Math.hypot(run.enemies[1].x - player.x, run.enemies[1].z - player.z),
  ).toBeGreaterThan(4.9);
  run.wave = 3;
  run.enemies.forEach((e) => (e.health = 0));
  run.finish(player, 0);
  run.nextWave();
  run.finish(player, 100);
  expect(run.state).toBe("defeat");
  expect(run.wave).toBe(3);
});
it("charges only for usable shop capacity and preserves rejected balances", () => {
  const sim = new PlayerWorldSimulation(1 / 60);
  const initial = sim.player;
  for (let i = 0; i < 2400 && sim.player.run.state === "active"; i++) {
    const p = sim.player;
    const e = p.enemies.find((e) => e.health && Math.hypot(e.x, e.z) <= 1.22);
    sim.step({ right: 0, forward: 0, sprint: false, fire: e });
  }
  expect(sim.player.run.currency).toBe(10);
  const buy = (shop: "ammo" | "heal") =>
    sim.step({ right: 0, forward: 0, sprint: false, shop });
  const hp = sim.player.health;
  expect(hp).toBeLessThan(100);
  buy("heal");
  expect(sim.player.health).toBe(Math.min(100, hp + 40));
  expect(sim.player.run.currency).toBe(7);
  for (const [reserve, currency] of [
    [84, 5],
    [108, 3],
    [120, 1],
    [120, 1],
  ]) {
    buy("ammo");
    expect(sim.player.combat.reserve).toBe(reserve);
    expect(sim.player.run.currency).toBe(currency);
  }
  buy("heal");
  expect(sim.player.run.currency).toBe(1);
  sim.reset();
  expect(sim.player).toEqual(initial);
});
