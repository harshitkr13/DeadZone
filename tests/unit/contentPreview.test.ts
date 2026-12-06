import { describe, expect, it } from "vitest";
import {
  mvpDefinition,
  RunConfiguration,
} from "../../src/content/runConfiguration";
import { Combat } from "../../src/combat/combat";
import { Projectiles, projectileCapacity } from "../../src/combat/projectiles";
import { previewRun, previewWeapons } from "../../src/content/contentPreview";
import { Pursuer } from "../../src/enemy/pursuer";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";

const dt = 1 / 60;
const origin = { x: 0, z: 0 };
const idle = { right: 0, forward: 0, sprint: false };
describe("Phase 07B preview", () => {
  it("holds the carbine to its simulation cooldown and stops on release", () => {
    const sim = new PlayerWorldSimulation(dt, previewRun(previewWeapons[1]));
    for (let tick = 1; tick <= 13; tick++) {
      sim.step({ ...idle, automaticAim: { x: 1, z: 0 } });
      expect(sim.player.combat.magazine).toBe(29 - Math.floor((tick - 1) / 6));
    }
    expect(sim.player.combat.magazine).toBe(27);
    expect(sim.player.combat.feedback.map((s) => s.id)).toEqual([2, 3]);
    for (let i = 0; i < 20; i++) sim.step();
    expect(sim.player.combat.magazine).toBe(27);
    sim.step({ ...idle, reload: true });
    expect(sim.player.combat.reload).toBe(2);
    sim.reset();
    expect(sim.player.combat).toMatchObject({
      magazine: 30,
      reserve: 120,
      reload: 0,
    });
  });
  it("resolves five deterministic rays as one shell, with one elimination", () => {
    const c = previewRun(previewWeapons[2]);
    const target = { id: "close", x: 0, z: 1, radius: 0.5, health: 48 };
    const combat = new Combat(target, c.weapon, c.map);
    combat.step(dt, origin, target);
    const shot = combat.state.shot!;
    expect(shot.impacts).toHaveLength(5);
    expect(shot.impacts[0].dx).toBeCloseTo(Math.sin(Math.PI / 15));
    expect(shot.impacts[4].dx).toBeCloseTo(-shot.impacts[0].dx);
    expect(shot.impacts.map((h) => h.damage)).toEqual([12, 12, 12, 12, 0]);
    expect(shot.impacts.filter((h) => h.eliminated)).toHaveLength(1);
    expect(Object.isFrozen(shot.impacts)).toBe(true);
    expect(combat.state.magazine).toBe(5);
    const covered = { ...target, x: 6, z: 0, health: 48 };
    const behind = new Combat(covered, c.weapon, c.map);
    behind.step(dt, origin, covered);
    expect(covered.health).toBe(48);
    expect(behind.state.shot?.impacts.some((hit) => hit.kind === "cover")).toBe(
      true,
    );
  });
  it("launches a finite pulse and sweeps nearest targets, cover and hostile ownership", () => {
    const c = previewRun(previewWeapons[3]);
    const projectiles = new Projectiles(c.map);
    const near = { id: "near", x: 0, z: 1, radius: 0.3, health: 100 };
    const far = { ...near, id: "far", z: 4 };
    const player = { ...origin, id: "player", radius: 0.4, health: 100 };
    const weapon = new Combat([far, near], c.weapon, c.map, projectiles);
    weapon.step(dt, origin, near);
    expect(near.health).toBe(100);
    expect(weapon.state.magazine).toBe(3);
    projectiles.step(dt, [far, near], player);
    expect(projectiles.snapshots[0].z).toBeCloseTo(14 * dt);
    projectiles.step(0.4, [far, near], player);
    expect([near.health, far.health, player.health]).toEqual([25, 100, 100]);
    const shot = {
      owner: "enemy",
      source: "spitter-1",
      speed: 8,
      remaining: 12,
      damage: 12,
    } as const;
    projectiles.launch({ x: 6, z: 0 }, { dx: -1, dz: 0 }, shot);
    projectiles.step(1, [near], player);
    expect(player.health).toBe(100);
    expect(projectiles.snapshots).toHaveLength(0);
    projectiles.launch({ x: 0, z: 3 }, { dx: 0, dz: -1 }, shot);
    projectiles.step(0.5, [near], player);
    expect(player.health).toBe(88);
    for (let i = 0; i < projectileCapacity; i++)
      expect(
        projectiles.launch(
          origin,
          { dx: -1, dz: 0 },
          { ...shot, remaining: 0.01 },
        ),
      ).toBe(true);
    expect(projectiles.launch(origin, { dx: -1, dz: 0 }, shot)).toBe(false);
    projectiles.step(dt, [], player);
    expect(projectiles.snapshots).toHaveLength(0);
  });
  it("uses distinct Rusher and Brute windups and attack damage", () => {
    const c = previewRun(previewWeapons[0]);
    for (const [id, ticks, damage] of [
      ["rusher", 15, 8],
      ["brute", 54, 30],
    ] as const) {
      const profile = c.waves[2].schedule.find((p) => p.definition.id === id)!;
      const enemy = new Pursuer(id, { x: 0, z: 0.9 }, profile, c.map);
      expect(enemy.step(dt, origin, 0.4)).toBe(0);
      for (let i = 1; i < ticks; i++)
        expect(enemy.step(dt, origin, 0.4)).toBe(0);
      expect(enemy.step(dt, origin, 0.4)).toBe(damage);
    }
  });
  it("launches an avoidable Spitter shot that outlives its source", () => {
    const c = previewRun(previewWeapons[0]);
    const profile = c.waves[2].schedule.find(
      (p) => p.definition.id === "spitter",
    )!;
    const enemy = new Pursuer("spitter", { x: 0, z: 6 }, profile, c.map),
      projectiles = new Projectiles(c.map);
    const step = () => enemy.step(dt, origin, 0.4, true, [], projectiles);
    step();
    expect(enemy.mode).toBe("windup");
    for (let i = 0; i < 39; i++) step();
    expect(projectiles.snapshots).toHaveLength(1);
    enemy.health = 0;
    step();
    const player = { id: "player", x: 1, z: 0, radius: 0.4, health: 100 };
    projectiles.step(1, [], player);
    expect(player.health).toBe(100);
    expect(projectiles.snapshots[0].source).toBe("spitter");
  });
  it("locks Charger direction and ends the dash on impact or cover", () => {
    const c = previewRun(previewWeapons[0]);
    const profile = c.waves[2].schedule.find(
      (p) => p.definition.id === "charger",
    )!;
    const charge = (
      origin: { x: number; z: number },
      aim: { x: number; z: number },
    ) => {
      const enemy = new Pursuer("charger", origin, profile, c.map);
      enemy.step(dt, aim, 0.4);
      for (let i = 0; i < 48; i++) enemy.step(dt, aim, 0.4);
      expect(enemy.mode).toBe("dash");
      return enemy;
    };
    const aim = { x: 0, z: 3 };
    const dodged = charge(origin, aim);
    for (let i = 0; i < 30; i++)
      expect(dodged.step(dt, { x: 1, z: 3 }, 0.4)).toBe(0);
    expect(dodged.snapshot).toMatchObject({ mode: "recovery", x: 0 });
    const hit = charge(origin, aim);
    let damage = 0;
    for (let i = 0; i < 30; i++) damage += hit.step(dt, aim, 0.4);
    expect(damage).toBe(20);
    const stopped = charge({ x: 2, z: 0 }, { x: 4, z: 0 });
    for (let i = 0; i < 30; i++) stopped.step(dt, { x: 6, z: 0 }, 0.4);
    expect(stopped.x).toBeLessThanOrEqual(4.5 - 0.45);
    expect(stopped.mode).toBe("recovery");
  });
});

it("wins the complete mixed preview using automatic aim, collection and shop commands", () => {
  const run = previewRun(previewWeapons[1]);
  const sim = new PlayerWorldSimulation(dt, run);
  const seen = new Set<string>();
  let held = sim.player;
  let maxSearchStarts = 0;
  for (let i = 0; i < 8000; i++) {
    const p = sim.player;
    if (p.run.state === "victory" || p.run.state === "defeat") {
      held = p;
      break;
    }
    const live = p.enemies
      .filter((e) => e.health > 0)
      .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
    live.forEach((e) => seen.add(e.archetype));
    const target = live.find(
      (e) =>
        Math.hypot(e.x, e.z) <
        (p.run.currency === 0 && p.run.damageLevel === 0 ? 1.23 : 9),
    );
    const shop =
      p.run.state === "intermission"
        ? p.run.damageLevel < 2 && p.run.currency >= 5
          ? "damage"
          : p.health < 100 && p.run.currency >= 3
            ? "heal"
            : "next"
        : undefined;
    sim.step({
      ...idle,
      automaticAim: target,
      reload: !p.combat.magazine,
      shop,
    });
    held = sim.player;
    const starts = held.enemies.reduce(
      (total, enemy) =>
        total +
        enemy.searches -
        (p.enemies.find((previous) => previous.id === enemy.id)?.searches ?? 0),
      0,
    );
    maxSearchStarts = Math.max(maxSearchStarts, starts);
    expect(starts).toBeLessThanOrEqual(1);
    expect(held.projectiles.length).toBeLessThanOrEqual(projectileCapacity);
  }
  expect(maxSearchStarts).toBe(1);
  expect(held.run).toMatchObject({
    state: "victory",
    wave: 3,
    eliminated: 12,
    damageLevel: 1,
  });
  expect(seen).toEqual(
    new Set(["pursuer", "rusher", "brute", "spitter", "charger"]),
  );
  expect(held.projectiles).toHaveLength(0);
  sim.reset();
  expect(sim.player.combat).toMatchObject({ magazine: 30, reserve: 120 });
  expect(sim.player.run.damageLevel).toBe(0);
});

it("rejects invalid mechanic parameters and isolates weapon restarts", () => {
  for (const weapon of [
    { ...previewWeapons[0], projectileSpeed: 4 },
    { ...previewWeapons[2], spread: { rays: 1, degrees: 24 } },
    { ...previewWeapons[3], projectileSpeed: 0 },
  ]) {
    expect(() => new RunConfiguration({ ...mvpDefinition, weapon })).toThrow(
      "Invalid weapon definition",
    );
  }
  const c = previewRun(previewWeapons[3]);
  const sim = new PlayerWorldSimulation(dt, c);
  sim.step({ ...idle, fire: { x: 0, z: 5 } });
  expect(sim.player.projectiles).toHaveLength(1);
  const charge = sim.player.projectiles[0];
  expect(charge.id).toBe(1);
  sim.reset();
  expect(sim.player.projectiles).toHaveLength(0);
  expect(sim.player.combat).toMatchObject({ magazine: 4, reserve: 20 });
  sim.step({ ...idle, fire: { x: 0, z: 5 } });
  expect(sim.player.projectiles[0].id).toBe(1);
  expect(sim.player.projectiles[0].z).toBe(charge.z);
});

it("gives a nearby Spitter space before it attacks", () => {
  const c = previewRun(previewWeapons[0]);
  const profile = c.waves[2].schedule.find(
    (p) => p.definition.id === "spitter",
  )!;
  const enemy = new Pursuer("spitter", { x: 0.25, z: 2.25 }, profile, c.map);
  const projectiles = new Projectiles(c.map);
  for (let i = 0; i < 60; i++)
    enemy.step(dt, origin, 0.4, true, [], projectiles);
  expect(enemy.z).toBeGreaterThan(3);
  expect(projectiles.snapshots).toHaveLength(0);
});
it("cancels a dead Charger's locked windup before it dashes", () => {
  const c = previewRun(previewWeapons[0]);
  const profile = c.waves[2].schedule.find(
    (p) => p.definition.id === "charger",
  )!;
  const enemy = new Pursuer("charger", { x: 0, z: 2 }, profile, c.map);
  enemy.step(dt, origin, 0.4);
  expect(enemy.mode).toBe("windup");
  enemy.health = 0;
  for (let i = 0; i < 60; i++) expect(enemy.step(dt, origin, 0.4)).toBe(0);
  expect(enemy.snapshot).toMatchObject({ z: 2, mode: "dead" });
});

it("rejects invalid bolts and expires a bolt on the exact boundary tick", () => {
  const c = previewRun(previewWeapons[3]);
  const shots = new Projectiles(c.map);
  const values = {
    owner: "player",
    source: "player",
    speed: 15,
    remaining: 10,
    damage: 75,
  } as const;
  const p = { ...origin, id: "player", radius: 0.4, health: 100 };
  expect(shots.launch(origin, { dx: 0, dz: 0 }, values)).toBe(false);
  expect(
    shots.launch(origin, { dx: 1, dz: 0 }, { ...values, damage: Infinity }),
  ).toBe(false);
  expect(shots.launch({ x: 19.75, z: 16 }, { dx: 2, dz: 0 }, values)).toBe(
    true,
  );
  expect(shots.snapshots[0]).toMatchObject({ id: 1, dx: 1 });
  shots.step(dt, [], p);
  expect(shots.snapshots).toHaveLength(0);
});

it("keeps pulse ammo and feedback intact when the bolt pool is full and reuses freed slots", () => {
  const c = previewRun(previewWeapons[3]);
  const shots = new Projectiles(c.map);
  const values = {
    owner: "enemy",
    source: "spitter",
    speed: 6,
    remaining: 4,
    damage: 12,
  } as const;
  const combat = new Combat([], c.weapon, c.map, shots);
  const p = { ...origin, id: "player", radius: 0.4, health: 100 };
  for (let i = 0; i < projectileCapacity; i++) {
    expect(shots.launch({ x: 0, z: 10 }, { dx: 0, dz: 1 }, values)).toBe(true);
  }
  const profile = c.waves[2].schedule.find(
    (e) => e.definition.id === "spitter",
  )!;
  const spitter = new Pursuer("trial-spitter", { x: 0, z: 6 }, profile, c.map);
  spitter.step(dt, p, 0.4, true, [], shots);
  for (let i = 0; i < 39; i++)
    expect(spitter.step(dt, p, 0.4, true, [], shots)).toBe(0);
  expect(spitter.mode).toBe("recovery");
  expect(shots.snapshots).toHaveLength(projectileCapacity);
  const before = combat.state;
  combat.step(dt, origin, { x: 1, z: 0 });
  expect(combat.state).toEqual(before);
  expect(new Set(shots.snapshots.map((shot) => shot.id)).size).toBe(
    projectileCapacity,
  );
  for (let i = 0; i < 39; i++) shots.step(dt, [], p);
  expect(shots.snapshots).toHaveLength(projectileCapacity);
  for (let i = 0; i < 3; i++) shots.step(dt, [], p);
  expect(shots.snapshots).toHaveLength(0);
  expect(p.health).toBe(100);
  combat.step(dt, origin, { x: 1, z: 0 });
  expect(combat.state.magazine).toBe(c.weapon.capacity - 1);
  expect(shots.snapshots[0].id).toBe(projectileCapacity + 1);
});

it("gives cover priority on a coincident projectile and target contact", () => {
  const c = previewRun(previewWeapons[3]);
  const shots = new Projectiles(c.map);
  const target = {
    x: 5,
    z: 0,
    id: "contact-fixture",
    radius: 0.5,
    health: 100,
  };
  const player = { ...origin, id: "player", radius: 0.4, health: 100 };
  shots.launch(
    origin,
    { dx: 1, dz: 0 },
    { owner: "player", source: "player", speed: 10, remaining: 8, damage: 75 },
  );
  shots.step(0.5, [target], player);
  expect(target.health).toBe(100);
  expect(shots.snapshots).toHaveLength(0);
});
