import {
  mvpDefinition,
  RunConfiguration,
} from "../../src/content/runConfiguration";
import { SurvivalEncounter } from "../../src/simulation/survivalEncounter";
import { describe, expect, it } from "vitest";
import { bossPreview, previewWeapons } from "../../src/content/contentPreview";
import { Projectiles } from "../../src/combat/projectiles";
import { Combat } from "../../src/combat/combat";
import { Pursuer } from "../../src/enemy/pursuer";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";

const dt = 1 / 60;
const origin = { x: 0, z: 0 };
const station = bossPreview("pumping-station", previewWeapons[1]);
const depot = bossPreview("freight-depot", previewWeapons[1]);
describe.each([station, depot])("$map.name preview", (run) => {
  it("warns at the selected entry for sixty ticks before an actor exists", () => {
    const sim = new PlayerWorldSimulation(dt, run);
    for (let i = 0; i < 30; i++) sim.step();
    const point = sim.player.run.warning;
    expect(point).toEqual(run.map.enemySpawns[0]);
    for (let i = 0; i < 59; i++) {
      sim.step();
      expect(sim.player.enemies).toHaveLength(0);
      expect(sim.player.run.warning).toEqual(point);
    }
    sim.step();
    expect(sim.player.enemies[0].id).toBe("pursuer-1");
    expect(sim.player.run.warning).toBeUndefined();
  });
  it("wins all waves with gameplay commands and resets the selected encounter", () => {
    const sim = new PlayerWorldSimulation(dt, run);
    let maximumSearches = 0;
    for (let i = 0; i < 7000; i++) {
      const p = sim.player;
      if (p.run.state === "victory" || p.run.state === "defeat") break;
      const target = p.enemies
        .filter((e) => e.health > 0)
        .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
      sim.step({
        right: 0,
        forward: 0,
        sprint: false,
        automaticAim: target,
        reload: !p.combat.magazine,
        shop: p.run.state === "intermission" ? "next" : undefined,
      });
      const starts = sim.player.enemies.reduce(
        (sum, e) =>
          sum +
          e.searches -
          (p.enemies.find((prev) => prev.id === e.id)?.searches ?? 0),
        0,
      );
      maximumSearches = Math.max(maximumSearches, starts);
    }
    expect(maximumSearches).toBe(1);
    expect(sim.player.run).toMatchObject({
      state: "victory",
      wave: 3,
      eliminated: 7,
    });
    expect(sim.player.projectiles).toHaveLength(0);
    sim.reset();
    expect(sim.player.run).toMatchObject({
      state: "active",
      wave: 1,
      eliminated: 0,
      pending: 2,
      currency: 0,
    });
    expect(sim.player.enemies).toHaveLength(0);
  });
  it("can reach a valid attack position continuously from every entry", () => {
    for (const entry of run.map.enemySpawns) {
      const boss = new Pursuer(
        "boss",
        entry,
        run.waves[2].schedule[0],
        run.map,
      );
      for (let tick = 0; tick < 2000 && boss.mode === "chase"; tick++) {
        boss.step(dt, run.map.spawn, 0.4);
      }
      expect(boss.mode, JSON.stringify(entry)).toBe("windup");
    }
  });
  it.each(previewWeapons)("applies $name to the boss collider", (weapon) => {
    const boss = new Pursuer(
      "boss",
      { x: 0, z: 2 },
      run.waves[2].schedule[0],
      run.map,
    );
    const shots = new Projectiles(run.map);
    const gun = new Combat(boss, weapon, run.map, shots);
    const before = boss.health;
    gun.step(dt, origin, boss);
    shots.step(0.3, [boss], {
      ...origin,
      radius: 0.4,
      health: 100,
      id: "player",
    });
    expect(boss.health).toBeLessThan(before);
  });
});
it("rechecks contact and shockwave range at resolution and gives a full recovery", () => {
  const boss = new Pursuer(
    "warden",
    origin,
    station.waves[2].schedule[0],
    station.map,
  );
  const close = { x: 1.5, z: 0 };
  boss.step(dt, close, 0.4);
  expect(boss.attack).toBe("contact");
  let damage = 0;
  for (let i = 0; i < 48; i++) damage += boss.step(dt, close, 0.4);
  expect(damage).toBe(25);
  for (let i = 0; i < 90; i++) expect(boss.step(dt, close, 0.4)).toBe(0);
  expect(boss.attack).toBe("shockwave");
  for (let i = 0; i < 66; i++)
    expect(boss.step(dt, { x: 4, z: 0 }, 0.4)).toBe(0);
  expect(boss.mode).toBe("recovery");
});
it.each([7, 8])(
  "locks aimed bolts at windup and handles %s free radial slots atomically",
  (free) => {
    const boss = new Pursuer(
      "overlord",
      origin,
      depot.waves[2].schedule[0],
      depot.map,
    );
    const shots = new Projectiles(depot.map);
    const tick = (x: number, z: number) =>
      boss.step(dt, { x, z }, 0.4, true, [], shots);
    tick(0, 9);
    for (let i = 0; i < 48; i++) tick(9, 0);
    expect(shots.snapshots.map((p) => p.damage)).toEqual([18, 18, 18]);
    expect(shots.snapshots[1]).toMatchObject({ dx: 0, dz: 1 });
    for (let i = 0; i < 64 - 3 - free; i++)
      shots.launch(
        origin,
        { dx: 1, dz: 0 },
        {
          owner: i % 2 ? "enemy" : "player",
          source: i % 2 ? "spitter" : "player",
          damage: 1,
          remaining: 10,
          speed: 7,
        },
      );
    const before = shots.snapshots;
    for (let i = 0; i < 84; i++) tick(0, 9);
    expect(boss.attack).toBe("radial");
    for (let i = 0; i < 72; i++) tick(0, 9);
    expect(boss.mode).toBe("recovery");
    expect(shots.snapshots.slice(0, before.length)).toEqual(before);
    const newBolts = shots.snapshots.slice(before.length);
    expect(newBolts).toHaveLength(free === 8 ? 8 : 0);
    expect(new Set(shots.snapshots.map((p) => p.id)).size).toBe(
      shots.snapshots.length,
    );
  },
);

it("lets solid pipe cover absorb the Warden shockwave and stop its locked charge", () => {
  const boss = new Pursuer(
    "warden",
    { x: 0, z: 10.2 },
    station.waves[2].schedule[0],
    station.map,
  );
  const front = { x: 0, z: 8 };
  boss.step(dt, front, 0.4);
  expect(boss.attack).toBe("shockwave");
  for (let i = 0; i < 66; i++)
    expect(boss.step(dt, { x: 0, z: 13.15 }, 0.4)).toBe(0);
  const charger = new Pursuer(
    "warden",
    { x: 0, z: 9 },
    station.waves[2].schedule[0],
    station.map,
  );
  // Commit diagonally alongside the pipe. Its inflated collider reaches the corner
  // even though the initial point-to-point sightline misses the footprint.
  const corner = { x: 3.1, z: 12 };
  charger.step(dt, corner, 0.4);
  expect(charger.attack).toBe("charge");
  const heading = charger.facing;
  for (let i = 0; i < 100; i++)
    expect(charger.step(dt, { x: -8, z: -8 }, 0.4)).toBe(0);
  expect(charger.mode).toBe("recovery");
  expect(charger.facing).toBe(heading);
  expect(Math.hypot(charger.x, charger.z - 9)).toBeLessThan(4);
});

it("grounds the shockwave once and cancels a second windup on lethal damage", () => {
  const boss = new Pursuer(
    "warden",
    origin,
    station.waves[2].schedule[0],
    station.map,
  );
  const player = { x: 2.5, z: 0 };
  boss.step(dt, player, 0.4);
  let damage = 0;
  for (let i = 0; i < 100; i++) damage += boss.step(dt, player, 0.4);
  expect(damage).toBe(20);
  for (let i = 0; i < 56; i++) boss.step(dt, player, 0.4);
  expect(boss.mode).toBe("windup");
  boss.health = 0;
  for (let i = 0; i < 90; i++) expect(boss.step(dt, player, 0.4)).toBe(0);
  expect(boss.mode).toBe("dead");
});

it("emits an eight-way radial fan that survives its source and respects cover", () => {
  const boss = new Pursuer(
    "overlord",
    origin,
    depot.waves[2].schedule[0],
    depot.map,
  );
  const shots = new Projectiles(depot.map);
  const player = { x: 0, z: 9, radius: 0.4, id: "player", health: 100 };
  for (let i = 0; i < 205; i++) boss.step(dt, player, 0.4, true, [], shots);
  const fan = shots.snapshots.filter((s) => s.damage === 12);
  expect(fan).toHaveLength(8);
  fan.forEach((s, i) => {
    expect(s.dx).toBeCloseTo(Math.sin((i * Math.PI) / 4));
    expect(s.dz).toBeCloseTo(Math.cos((i * Math.PI) / 4));
  });
  boss.health = 0;
  boss.step(dt, player, 0.4, true, [], shots);
  const covered = { ...player, x: 10, z: -10 };
  for (let i = 0; i < 200; i++) shots.step(dt, [boss], covered);
  expect(covered.health).toBe(100);
  expect(shots.snapshots).toHaveLength(0);
});

it("keeps a safe replacement entry after the original entry becomes available again", () => {
  const encounter = new SurvivalEncounter(station);
  const [first, replacement] = station.map.enemySpawns;
  for (let i = 0; i < 30; i++) encounter.advance(origin, 0.4, dt);
  expect(encounter.warning).toEqual(first);
  encounter.advance(first, 0.4, dt);
  expect(encounter.warning).toEqual(replacement);
  for (let i = 0; i < 59; i++) {
    encounter.advance(origin, 0.4, dt);
    expect(encounter.warning).toEqual(replacement);
    expect(encounter.enemies).toHaveLength(0);
  }
  encounter.advance(origin, 0.4, dt);
  expect(encounter.warning).toBeUndefined();
  expect(encounter.enemies[0]).toMatchObject({ id: "pursuer-1" });
  expect(
    Math.hypot(
      encounter.enemies[0].x - replacement.x,
      encounter.enemies[0].z - replacement.z,
    ),
  ).toBeLessThan(0.1);
});

it("completes Pumping Station using Pulse Launcher commands", () => {
  const run = bossPreview("pumping-station", previewWeapons[3]);
  const sim = new PlayerWorldSimulation(dt, run);
  for (let i = 0; i < 9500; i++) {
    const p = sim.player;
    if (p.run.state === "victory" || p.run.state === "defeat") break;
    const target = p.enemies
      .filter((e) => e.health > 0)
      .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
    const canFire =
      target &&
      (p.run.eliminated !== 0 || Math.hypot(target.x, target.z) < 1.24);
    const shop =
      p.run.state === "intermission"
        ? p.run.damageLevel < 2 && p.run.currency >= 5
          ? "damage"
          : p.health < 100 && p.run.currency >= 3
            ? "heal"
            : "next"
        : undefined;
    sim.step({
      right: 0,
      forward: 0,
      sprint: false,
      fire: canFire ? target : undefined,
      reload: !p.combat.magazine,
      shop,
    });
  }
  expect(sim.player.run).toMatchObject({ state: "victory", eliminated: 7 });
});

it("cancels a due Warden shockwave with a lethal scatter and registers the reward once", () => {
  const warden = station.waves[2].schedule[0].definition;
  const run = new RunConfiguration({
    ...mvpDefinition,
    map: station.map,
    weapon: previewWeapons[2],
    enemies: [{ ...warden, health: 1, reach: 3 }],
    waves: [
      {
        ...mvpDefinition.waves[0],
        maxAlive: 1,
        groups: [{ enemyId: warden.id, count: 1 }],
      },
    ],
  });
  const sim = new PlayerWorldSimulation(dt, run);
  let boss = sim.player.enemies[0];
  for (
    let i = 0;
    i < 1000 && !(boss.attack === "shockwave" && boss.timer <= dt + 1e-9);
    i++
  ) {
    sim.step();
    boss = sim.player.enemies[0];
  }
  expect(boss).toMatchObject({ attack: "shockwave", mode: "windup" });
  expect(boss.timer).toBeCloseTo(dt);
  sim.step({ right: 0, forward: 0, sprint: false, fire: boss });
  expect(sim.player.health).toBe(100);
  expect(sim.player.run).toMatchObject({ state: "victory", eliminated: 1 });
  expect(
    sim.player.combat.shot?.impacts.filter((hit) => hit.eliminated),
  ).toHaveLength(1);
  expect(sim.player.run.pickups.map((p) => p.id)).toEqual([boss.id]);
  sim.step();
  expect(sim.player.run.pickups.map((p) => p.id)).toEqual([boss.id]);
});
