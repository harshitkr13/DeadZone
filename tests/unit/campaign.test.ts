import { Projectiles } from "../../src/combat/projectiles";
import { Pursuer } from "../../src/enemy/pursuer";
import { describe, expect, it } from "vitest";
import {
  campaignConfiguration,
  CampaignSession,
  campaignMaps,
} from "../../src/content/campaign";
import {
  PlayerWorldSimulation,
  type Command,
} from "../../src/simulation/playerWorldSimulation";
import {
  bossPreview,
  previewEnemies,
  previewWeapons,
  warden,
  overlord,
} from "../../src/content/contentPreview";
import { coverDistance } from "../../src/combat/combat";

const dt = 1 / 60;
const carbine = previewWeapons[1].id;
const idle = { right: 0, forward: 0, sprint: false };

describe.each(campaignMaps)("$name campaign", (map) => {
  it.each(["easy", "normal", "hard"])(
    "validates ten waves on %s",
    (difficulty) => {
      const c = campaignConfiguration(map.id, difficulty, carbine);
      const normal = campaignConfiguration(map.id, "normal", carbine);
      const scale =
        difficulty === "easy" ? 1.2 : difficulty === "hard" ? 0.85 : 1;
      expect(c.waves).toHaveLength(10);
      expect(c.pickupCapacity).toBe(
        map.id === "salvage-yard" ? 60 : map.id === "pumping-station" ? 55 : 68,
      );
      expect(
        c.waves.map((w) => w.schedule.map((e) => e.definition.id)),
      ).toEqual(
        normal.waves.map((w) => w.schedule.map((e) => e.definition.id)),
      );
      expect(c.waves.map((w) => w.intervalTicks)).toEqual(
        normal.waves.map((w) => Math.round(w.intervalTicks * scale)),
      );
      expect(
        c.waves.every(
          (w) =>
            w.warningTicks === 60 &&
            w.maxAlive <= (map.id === "salvage-yard" ? 6 : 8),
        ),
      ).toBe(true);
      expect(c.economy.reward).toBe(difficulty === "easy" ? 6 : 5);
      expect(c.weapon).toEqual(normal.weapon);
      expect(c.difficulty.enemyDamageScale).toBe(1);
      const health =
        difficulty === "easy" ? 0.8 : difficulty === "hard" ? 1.25 : 1;
      const damage =
        difficulty === "easy" ? 0.7 : difficulty === "hard" ? 1.3 : 1;
      const profiles = new Map(
        c.waves
          .flatMap((wave) => wave.schedule)
          .map((profile) => [profile.definition.id, profile]),
      );
      for (const base of previewEnemies) {
        const profile = profiles.get(base.id)!;
        expect(profile.definition).toEqual({
          ...base,
          health: Math.round(base.health * health),
          damage: Math.round(base.damage * damage),
        });
        expect(profile.damage).toBe(profile.definition.damage);
      }
      if (map.id !== "salvage-yard") {
        const base = map.id === "pumping-station" ? warden : overlord;
        const boss = c.waves[9].schedule[0].definition;
        expect(c.waves[9].schedule).toHaveLength(1);
        expect(boss).toMatchObject({
          id: base.id,
          radius: base.radius,
          speed: base.speed,
          windup: base.windup,
          health: Math.round(base.health * health),
          damage: Math.round(base.damage * damage),
        });
        if (base.shockwave)
          expect(boss.shockwave).toMatchObject({
            damage: Math.round(base.shockwave.damage * damage),
            contactDamage: Math.round(base.shockwave.contactDamage * damage),
          });
        if (base.burst)
          expect(boss.burst?.damage).toBe(
            Math.round(base.burst.damage * damage),
          );
      }
    },
  );
});

function win(sim: PlayerWorldSimulation, intermissionDelay = 0) {
  let bought = false;
  let starts = 0;
  let delayed = false;
  for (let tick = 0; tick < 42000; tick++) {
    const p = sim.player;
    if (p.run.state === "victory" || p.run.state === "defeat") break;
    const visible = p.enemies
      .filter((e) => e.health > 0)
      .map((e) => ({ e, d: Math.hypot(e.x - p.x, e.z - p.z) }))
      .sort((a, b) => a.d - b.d)
      .find(
        ({ e, d }) =>
          d > 0 &&
          coverDistance(
            p,
            (e.x - p.x) / d,
            (e.z - p.z) / d,
            d,
            sim.configuration.map,
          ) === Infinity,
      );
    const target =
      visible && (p.run.eliminated >= 2 || visible.d < 1.24)
        ? visible.e
        : undefined;
    let shop: Command["shop"];
    if (p.run.state === "intermission")
      shop =
        p.run.currency >= 5 && p.run.damageLevel < 2
          ? "damage"
          : p.run.currency >= 3 && p.health < 100
            ? "heal"
            : p.run.currency >= 2 && p.combat.reserve < 96
              ? "ammo"
              : "next";
    if (shop === "next" && !delayed) {
      for (let i = 0; i < intermissionDelay; i++) sim.step();
      delayed = true;
    }
    sim.step({
      ...idle,
      automaticAim: target,
      reload: !p.combat.magazine,
      shop,
    });
    const after = sim.player;
    bought ||= after.run.damageLevel > 0;
    starts = Math.max(
      starts,
      after.enemies.reduce(
        (sum, e) =>
          sum +
          e.searches -
          (p.enemies.find((old) => old.id === e.id)?.searches ?? 0),
        0,
      ),
    );
    if (after.projectiles.length > 64)
      throw Error("Projectile capacity exceeded");
  }
  expect(sim.player.run, sim.configuration.map.id).toMatchObject({
    state: "victory",
    wave: 10,
    eliminated: sim.configuration.pickupCapacity,
  });
  expect(starts).toBe(1);
  expect(bought).toBe(true);
}

it("completes all three Normal maps through normal combat and shop commands", () => {
  const session = new CampaignSession();
  expect(() => session.prepare("pumping-station", "normal", carbine)).toThrow(
    "locked",
  );
  expect(() =>
    session.prepare("salvage-yard", "normal", "pulse-launcher"),
  ).toThrow("locked");
  expect(() => session.prepare("salvage-yard", "unknown", carbine)).toThrow(
    "Invalid",
  );
  for (const map of campaignMaps) {
    const selected = session.prepare(map.id, "normal", carbine);
    selected.activate();
    const sim = new PlayerWorldSimulation(dt, selected.configuration);
    win(sim);
    const result = sim.takeOutcome();
    expect(result).toMatchObject({ outcome: "victory", completedWaves: 10 });
    expect(Object.isFrozen(result)).toBe(true);
    expect(sim.takeOutcome()).toBeUndefined();
    const update = selected.finish(result!);
    expect(update?.result.mapId).toBe(map.id);
    expect(selected.finish(result!)).toBeUndefined();
    sim.reset();
    expect(sim.player.run).toMatchObject({
      state: "active",
      wave: 1,
      currency: 0,
      damageLevel: 0,
      pickups: [],
    });
    expect(session.best(map.id)?.difficultyId).toBe("normal");
  }
  expect(session.completed).toBe(true);
  expect(session.canUseWeapon("scattergun")).toBe(true);
  expect(session.canUseWeapon("pulse-launcher")).toBe(true);
});

it.each(["easy", "hard"])(
  "applies %s damage to actual boss attack resolutions",
  (difficulty) => {
    const factor = difficulty === "easy" ? 0.7 : 1.3;
    const station = campaignConfiguration(
      "pumping-station",
      difficulty,
      carbine,
    );
    for (const [distance, attack, damage] of [
      [1.5, "contact", 25],
      [2.5, "shockwave", 20],
      [4, "charge", 30],
    ] as const) {
      const warden = new Pursuer(
        "warden",
        { x: 0, z: 0 },
        station.waves[9].schedule[0],
        station.map,
      );
      let total = warden.step(dt, { x: distance, z: 0 }, 0.4);
      expect(warden.attack).toBe(attack);
      for (let i = 0; i < 105; i++)
        total += warden.step(dt, { x: distance, z: 0 }, 0.4);
      expect(total).toBe(Math.round(damage * factor));
    }
    const depot = campaignConfiguration("freight-depot", difficulty, carbine);
    const boss = new Pursuer(
      "overlord",
      { x: 0, z: 0 },
      depot.waves[9].schedule[0],
      depot.map,
    );
    const bolts = new Projectiles(depot.map);
    for (let i = 0; i < 205; i++)
      boss.step(dt, { x: 0, z: 9 }, 0.4, true, [], bolts);
    expect(bolts.snapshots.map((bolt) => bolt.damage)).toEqual([
      ...Array(3).fill(Math.round(18 * factor)),
      ...Array(8).fill(Math.round(12 * factor)),
    ]);
  },
);
it.each(["easy", "hard"])(
  "plays a %s first wave, defeats the exposed player, and restarts without unlocking content",
  (difficulty) => {
    const session = new CampaignSession();
    const selection = session.prepare("salvage-yard", difficulty, carbine);
    selection.activate();
    const sim = new PlayerWorldSimulation(dt, selection.configuration);
    for (let i = 0; i < 3500 && sim.player.run.state === "active"; i++) {
      const player = sim.player;
      const target = player.enemies.find(
        (enemy) => enemy.health > 0 && Math.hypot(enemy.x, enemy.z) < 1.24,
      );
      sim.step({
        ...idle,
        automaticAim: target,
        reload: !player.combat.magazine,
      });
    }
    expect(sim.player.run).toMatchObject({
      state: "intermission",
      wave: 1,
      currency: difficulty === "easy" ? 12 : 10,
    });
    sim.step({ ...idle, shop: "damage" });
    sim.step({ ...idle, shop: "next" });
    for (let i = 0; i < 3000 && sim.player.health > 0; i++) sim.step();
    const outcome = sim.takeOutcome();
    expect(outcome).toMatchObject({ outcome: "defeat", completedWaves: 1 });
    expect(selection.finish(outcome!)?.unlocked).toEqual([]);
    expect(session.canStartMap("pumping-station")).toBe(false);
    sim.reset();
    expect(sim.player.health).toBe(100);
    expect(sim.player.run.damageLevel).toBe(0);
    expect(sim.configuration.difficulty.id).toBe(difficulty);
  },
);
it("ranks best results by difficulty and then elapsed ticks", () => {
  const session = new CampaignSession();
  const clear = (difficulty: string, delay: number) => {
    const run = session.prepare("salvage-yard", difficulty, carbine);
    run.activate();
    const sim = new PlayerWorldSimulation(dt, run.configuration);
    win(sim, delay);
    return run.finish(sim.takeOutcome()!)!;
  };
  const normal = clear("normal", 0);
  expect(normal.unlocked).toEqual(["Pumping Station", "Scattergun"]);
  expect(clear("easy", 0).unlocked).toEqual([]);
  expect(session.best("salvage-yard")).toBe(normal.result);
  const hard = clear("hard", 1800);
  expect(hard.result.ticks).toBeGreaterThan(normal.result.ticks);
  expect(session.best("salvage-yard")).toBe(hard.result);
  const faster = clear("hard", 0);
  expect(faster.result.ticks).toBeLessThan(hard.result.ticks);
  expect(session.best("salvage-yard")).toBe(faster.result);
  expect(clear("hard", 0).result.ticks).toBe(faster.result.ticks);
  expect(session.best("salvage-yard")).toBe(faster.result);
  expect(session.canUseWeapon("pulse-launcher")).toBe(false);
  expect(session.completed).toBe(false);
});

it("does not unlock a campaign map after a completed industrial preview", () => {
  const session = new CampaignSession();
  const preview = new PlayerWorldSimulation(
    dt,
    bossPreview("pumping-station", previewWeapons[1]),
  );
  for (let i = 0; i < 7000; i++) {
    const player = preview.player;
    if (player.run.state === "victory" || player.run.state === "defeat") break;
    const target = player.enemies
      .filter((e) => e.health > 0)
      .sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
    preview.step({
      ...idle,
      automaticAim: target,
      reload: !player.combat.magazine,
      shop: player.run.state === "intermission" ? "next" : undefined,
    });
  }
  const result = preview.takeOutcome();
  expect(result).toMatchObject({
    outcome: "victory",
    completedWaves: 3,
    eliminations: 7,
  });
  const campaign = session.prepare("salvage-yard", "normal", carbine);
  campaign.activate();
  expect(campaign.finish(result!)).toBeUndefined();
  expect(session.canStartMap("pumping-station")).toBe(false);
});

it("rejects forged, cross-attempt, retired and pre-restart outcomes", () => {
  const session = new CampaignSession();
  const first = session.prepare("salvage-yard", "normal", carbine);
  first.activate();
  const sim = new PlayerWorldSimulation(dt, first.configuration);
  win(sim);
  const authentic = sim.takeOutcome()!;
  expect(first.finish({ ...authentic })).toBeUndefined();
  const next = session.prepare("salvage-yard", "normal", carbine);
  next.activate();
  first.activate();
  expect(first.finish(authentic)).toBeUndefined();
  expect(next.finish(authentic)).toBeUndefined();
  const replacement = new PlayerWorldSimulation(dt, next.configuration);
  win(replacement);
  const beforeRestart = replacement.takeOutcome()!;
  replacement.reset();
  expect(next.finish(beforeRestart)).toBeUndefined();
  win(replacement);
  const beforePreview = replacement.takeOutcome()!;
  session.retire();
  expect(next.finish(beforePreview)).toBeUndefined();
  expect(session.canStartMap("pumping-station")).toBe(false);
});

it("warns for the final 60 ticks of the opening 90-tick countdown", () => {
  const configuration = campaignConfiguration("freight-depot", "hard", carbine);
  const sim = new PlayerWorldSimulation(dt, configuration);
  for (let i = 0; i < 29; i++) sim.step();
  expect(sim.player.run.warning).toBeUndefined();
  sim.step();
  expect(sim.player.run.warning).toEqual(configuration.map.enemySpawns[0]);
  for (let i = 0; i < 59; i++) sim.step();
  expect(sim.player.run.pending).toBe(4);
  expect(sim.player.enemies).toHaveLength(0);
  sim.step();
  expect(sim.ticks).toBe(90);
  expect(sim.player.run.warning).toBeUndefined();
  expect(sim.player.run.pending).toBe(3);
  expect(sim.player.enemies[0].archetype).toBe("pursuer");
});
