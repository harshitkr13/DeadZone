import { expect, it } from "vitest";
import {
  campaignConfiguration,
  CampaignSession,
  type StoredResult,
} from "../../src/content/campaign";
import {
  endlessEliminations,
  endlessWave,
  maxEndlessWave,
  maxRunTicks,
} from "../../src/content/endless";
import {
  decodeProgression,
  ProgressionStorage,
  progressionKey,
} from "../../src/content/progressionStorage";
import { SurvivalEncounter } from "../../src/simulation/survivalEncounter";
import {
  PlayerWorldSimulation,
  type Command,
} from "../../src/simulation/playerWorldSimulation";
import { coverDistance } from "../../src/combat/combat";

const maps = ["salvage-yard", "pumping-station", "freight-depot"] as const;
const campaign = maps.map((mapId, i): StoredResult => ({
  mode: "campaign",
  mapId,
  difficultyId: "normal",
  weaponId: "rapid-carbine",
  completedWaves: 10,
  eliminations: [60, 55, 68][i],
  ticks: 12000,
}));
const endless: StoredResult = {
  mode: "endless",
  mapId: "pumping-station",
  difficultyId: "normal",
  weaponId: "rapid-carbine",
  completedWaves: 11,
  eliminations: endlessEliminations("pumping-station", 11),
  ticks: 12000,
};
const raw = (records = { campaign, endless: [endless] }) =>
  JSON.stringify({ version: 1, ...records });
const dt = 1 / 60;
const idle = { right: 0, forward: 0, sprint: false };

it("validates and restores unlocks and endless records from the owned storage key", () => {
  const values = new Map<string, string>([["other", "keep"]]);
  const store = new ProgressionStorage(() => ({
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      values.set(key, value);
    },
    removeItem: (key) => {
      values.delete(key);
    },
  }));
  expect(store.load()).toEqual({ campaign: [], endless: [] });
  expect(
    new CampaignSession().prepare.bind(
      new CampaignSession(),
      "salvage-yard",
      "normal",
      "rapid-carbine",
      "endless",
    ),
  ).toThrow("locked");
  expect(store.save(decodeProgression(raw()))).toBe(true);
  const session = new CampaignSession(store.load());
  expect(session.completed).toBe(true);
  expect(session.canUseWeapon("pulse-launcher")).toBe(true);
  expect(session.bestEndless(endless.mapId, endless.difficultyId)).toEqual(
    endless,
  );
  expect(store.reset()).toBe(true);
  expect(values.get("other")).toBe("keep");
  expect(values.has(progressionKey)).toBe(false);
});
it("rejects malformed, inconsistent, oversized and extra-field saves", () => {
  for (const invalid of [
    "{",
    "null",
    raw({ campaign: [campaign[2]], endless: [] }),
    raw({ campaign, endless: [endless, endless] }),
    raw({ campaign, endless: [{ ...endless, eliminations: 1 }] }),
    raw({ campaign, endless: [{ ...endless, ticks: 1.5 }] }),
    raw({
      campaign,
      endless: [{ ...endless, ticks: Number.MAX_SAFE_INTEGER }],
    }),
    raw({ campaign, endless: [{ ...endless, mapId: "unknown" }] }),
    raw({ campaign: [{ ...campaign[0], weaponId: "unknown" }], endless: [] }),
    JSON.stringify({ version: 1, campaign, endless: [], unlocked: true }),
    " ".repeat(8200),
  ])
    expect(() => decodeProgression(invalid)).toThrow();
});
it("preserves incompatible saves and keeps gameplay records readable after storage failures", () => {
  let value: string | null = "{";
  let calls = 0;
  const port = {
    getItem: () => value,
    setItem: () => {
      calls++;
      throw new Error("QuotaExceededError");
    },
    removeItem: () => {
      calls++;
      throw Error("denied");
    },
  };
  const store = new ProgressionStorage(() => port);
  expect(store.load().campaign).toEqual([]);
  expect(store.status).toBe("recovered");
  expect(store.save({ campaign, endless: [] })).toBe(false);
  expect(store.status).toBe("unsaved");
  expect(store.reset()).toBe(false);
  expect(calls).toBe(2);
  value = '{"version":2}';
  expect(store.save({ campaign, endless: [] })).toBe(false);
  expect(store.status).toBe("incompatible");
  expect(store.reset()).toBe(false);
  expect(calls).toBe(2);
  expect(value).toBe('{"version":2}');
  const denied = new ProgressionStorage(() => {
    throw Error("Denied");
  });
  expect(denied.load().campaign).toEqual([]);
  expect(denied.status).toBe("unavailable");
});
it("generates deterministic, bounded waves and only the original site bosses", () => {
  expect(endlessWave("salvage-yard", 1, 1)).toEqual(
    endlessWave("salvage-yard", 1, 1),
  );
  expect(endlessWave("pumping-station", 10, 1).groups).toEqual([
    { enemyId: "warden", count: 1 },
  ]);
  expect(endlessWave("freight-depot", 20, 1).groups).toEqual([
    { enemyId: "overlord", count: 1 },
  ]);
  expect(
    endlessWave("salvage-yard", 10, 1).groups.some(
      (g) => g.enemyId === "charger",
    ),
  ).toBe(true);
  expect(
    endlessWave("salvage-yard", 1, 1).groups.map((g) => g.enemyId),
  ).toEqual(["pursuer", "rusher", "pursuer"]);
  expect(
    endlessWave("salvage-yard", 4, 1).groups.some((g) => g.enemyId === "brute"),
  ).toBe(true);
  for (const map of ["pumping-station", "freight-depot"]) {
    const boss = map === "pumping-station" ? "warden" : "overlord";
    for (const wave of [9, 10, 11, 19, 20, 21]) {
      const generated = endlessWave(map, wave, 1);
      if (wave % 10 === 0)
        expect(generated.groups).toEqual([{ enemyId: boss, count: 1 }]);
      else
        expect(generated.groups.every((group) => group.enemyId !== boss)).toBe(
          true,
        );
      expect(generated.firstSpawnTicks).toBe(90);
      expect(generated.warningTicks).toBe(60);
      expect(generated.intervalTicks).toBe(Math.max(60, 90 - 2 * (wave - 1)));
    }
  }
  expect(endlessWave("salvage-yard", 1, 0.85).intervalTicks).toBe(77);
  expect(endlessWave("salvage-yard", 1, 1.2).intervalTicks).toBe(108);
  const last = endlessWave("freight-depot", maxEndlessWave - 1, 0.85);
  expect(last.groups).toHaveLength(24);
  expect(last.maxAlive).toBe(8);
  expect(last.intervalTicks).toBe(60);
  expect(() => endlessWave("freight-depot", maxEndlessWave + 1, 1)).toThrow();
  expect(() => endlessWave("freight-depot", Infinity, 1)).toThrow();
});

it(
  "retires actors, drops and wave definitions across 1,000 synthetic transitions",
  // Around 1.34 million simulated ticks can exceed 15 seconds under some loads.
  { timeout: 30000 },
  () => {
    const config = campaignConfiguration(
      "pumping-station",
      "normal",
      "rapid-carbine",
      true,
    );
    const encounter = new SurvivalEncounter(config);
    const player = { x: 0, z: 0 };
    let eliminations = 0,
      peak = 0;
    const seen = new Set<string>();
    for (let wave = 1; wave <= 1000; wave++) {
      expect(encounter.wave).toBe(wave);
      while (encounter.pending) {
        encounter.advance(player, 0.4, dt);
        for (const e of encounter.enemies)
          if (e.health) {
            expect(seen.has(e.id)).toBe(false);
            seen.add(e.id);
            e.health = 0;
          }
      }
      encounter.advance(player, 0.4, dt);
      encounter.finish(player, 100);
      expect(encounter.state).toBe("intermission");
      expect(encounter.completedWaves).toBe(wave);
      peak = Math.max(peak, encounter.enemies.length, encounter.pickups.length);
      eliminations += encounter.enemies.length;
      encounter.nextWave();
      expect(encounter.enemies).toHaveLength(0);
      expect(encounter.pickups).toHaveLength(0);
      expect(config.waves).toHaveLength(1);
    }
    expect(peak).toBe(24);
    expect(eliminations).toBe(endlessEliminations("pumping-station", 1000));
    expect(encounter.eliminated).toBe(eliminations);
  },
);

it("earns an authoritative wave-eleven checkpoint by combat and preserves it on restart and defeat", () => {
  const session = new CampaignSession({ campaign, endless: [] });
  const run = session.prepare(
    "pumping-station",
    "normal",
    "rapid-carbine",
    "endless",
  );
  run.activate();
  const sim = new PlayerWorldSimulation(dt, run.configuration);
  let changes = 0;
  let searches = 0;
  for (
    let tick = 0;
    tick < 30000 && sim.player.run.completedWaves < 11;
    tick++
  ) {
    const p = sim.player;
    if (p.run.state === "defeat") break;
    const shot = p.enemies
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
            run.configuration.map,
          ) === Infinity,
      );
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
    sim.step({
      ...idle,
      automaticAim:
        shot && (p.run.eliminated >= 2 || shot.d < 1.24) ? shot.e : undefined,
      reload: !p.combat.magazine,
      shop,
    });
    const after = sim.player;
    expect(after.run.pickups.length).toBeLessThanOrEqual(24);
    expect(after.projectiles.length).toBeLessThanOrEqual(64);
    expect(after.combat.feedback.length).toBeLessThanOrEqual(5);
    searches = Math.max(
      searches,
      after.enemies.reduce(
        (sum, e) =>
          sum +
          e.searches -
          (p.enemies.find((old) => old.id === e.id)?.searches ?? 0),
        0,
      ),
    );
    const outcome = sim.takeOutcome();
    if (outcome) {
      expect(run.finish({ ...outcome })).toBeUndefined();
      if (run.finish(outcome)?.changed) changes++;
      expect(run.finish(outcome)).toBeUndefined();
    }
  }
  expect(sim.player.run).toMatchObject({
    completedWaves: 11,
    state: "intermission",
  });
  expect(changes).toBe(11);
  expect(searches).toBe(1);
  const best = session.bestEndless("pumping-station", "normal");
  expect(best?.completedWaves).toBe(11);
  sim.step({ ...idle, shop: "next" });
  for (let i = 0; i < 3000 && sim.player.health > 0; i++) sim.step();
  expect(sim.player.run.state).toBe("defeat");
  expect(run.finish(sim.takeOutcome()!)?.changed).toBe(false);
  sim.reset();
  expect(sim.player.run).toMatchObject({
    wave: 1,
    completedWaves: 0,
    currency: 0,
    damageLevel: 0,
    pickups: [],
  });
  expect(session.bestEndless("pumping-station", "normal")).toBe(best);
  const reloaded = new CampaignSession(
    decodeProgression(JSON.stringify({ version: 1, ...session.records() })),
  );
  expect(
    reloaded.bestEndless("pumping-station", "normal")?.completedWaves,
  ).toBe(11);
  session.reset();
  expect(session.completed).toBe(false);
});

it("revokes an unclaimed checkpoint on advance while retaining an in-progress reload", () => {
  const session = new CampaignSession({ campaign, endless: [] });
  const run = session.prepare(
    "pumping-station",
    "normal",
    "rapid-carbine",
    "endless",
  );
  run.activate();
  const sim = new PlayerWorldSimulation(dt, run.configuration);
  for (let i = 0; i < 5000 && sim.player.run.completedWaves === 0; i++) {
    const p = sim.player;
    const target = p.enemies.find(
      (e) => e.health > 0 && Math.hypot(e.x, e.z) < 4,
    );
    sim.step({ ...idle, automaticAim: target, reload: !p.combat.magazine });
  }
  const checkpoint = sim.takeOutcome()!;
  expect(checkpoint).toMatchObject({
    outcome: "wave-clear",
    completedWaves: 1,
  });
  sim.step({ ...idle, reload: true });
  expect(sim.player.combat.reload).toBeGreaterThan(0);
  sim.step({ ...idle, shop: "next" });
  expect(sim.player.run.wave).toBe(2);
  expect(sim.player.combat.reload).toBeGreaterThan(0);
  expect(sim.player.combat.shot).toBeUndefined();
  expect(run.finish(checkpoint)).toBeUndefined();
  for (let i = 0; i < 5000 && sim.player.run.completedWaves < 2; i++) {
    const p = sim.player;
    const target = p.enemies.find(
      (e) => e.health > 0 && Math.hypot(e.x, e.z) < 4,
    );
    sim.step({ ...idle, automaticAim: target, reload: !p.combat.magazine });
  }
  const second = sim.takeOutcome()!;
  expect(second).toMatchObject({ outcome: "wave-clear", completedWaves: 2 });
  session.reset();
  expect(run.finish(second)).toBeUndefined();
  expect(session.records()).toEqual({ campaign: [], endless: [] });
});

it("retries exactly the latest failed write on demand and cancels it on reset", () => {
  let raw: string | null = null;
  let writes = 0,
    blocked = true;
  const store = new ProgressionStorage(() => ({
    getItem: () => raw,
    setItem: (_key, value) => {
      writes++;
      if (blocked) throw Error("quota");
      raw = value;
    },
    removeItem: () => {
      throw Error("denied");
    },
  }));
  expect(store.save({ campaign, endless: [] })).toBe(false);
  expect(store.save({ campaign, endless: [endless] })).toBe(false);
  expect(store.canRetry).toBe(true);
  blocked = false;
  expect(store.retry()).toBe(true);
  expect(store.canRetry).toBe(false);
  expect(decodeProgression(raw!).endless).toEqual([endless]);
  expect(store.retry()).toBe(false);
  expect(writes).toBe(3);
  blocked = true;
  expect(store.save({ campaign, endless: [] })).toBe(false);
  expect(store.reset()).toBe(false);
  expect(store.canRetry).toBe(false);
  expect(store.retry()).toBe(false);
  expect(writes).toBe(4);
});
it("keeps oversized saves and newly detected incompatible saves intact on retry and reset", () => {
  let value = " ".repeat(8193);
  let writes = 0;
  let removals = 0;
  let blocked = false;
  const port = {
    getItem: () => value,
    setItem: () => {
      writes++;
      if (blocked) throw Error("quota");
    },
    removeItem: () => {
      removals++;
    },
  };
  const first = new ProgressionStorage(() => port);
  expect(first.load()).toEqual({ campaign: [], endless: [] });
  expect(first.save({ campaign, endless: [] })).toBe(false);
  expect(first.reset()).toBe(false);
  expect(value).toHaveLength(8193);
  value = "";
  const second = new ProgressionStorage(() => port);
  blocked = true;
  expect(second.save({ campaign, endless: [] })).toBe(false);
  value = '{"version":2}';
  expect(second.retry()).toBe(false);
  expect(second.status).toBe("incompatible");
  expect(second.canRetry).toBe(false);
  expect(second.reset()).toBe(false);
  expect(value).toBe('{"version":2}');
  expect(writes).toBe(1);
  expect(removals).toBe(0);
});
it("ends at the tick limit and leaves the maximum wave in intermission", () => {
  const c = campaignConfiguration(
    "salvage-yard",
    "normal",
    "rapid-carbine",
    true,
  );
  const sim = new PlayerWorldSimulation(dt, c);
  sim.ticks = maxRunTicks - 1;
  sim.step();
  expect(sim.takeOutcome()).toMatchObject({
    outcome: "defeat",
    completedWaves: 0,
    ticks: maxRunTicks,
  });
  sim.step();
  expect(sim.ticks).toBe(maxRunTicks);
  expect(sim.takeOutcome()).toBeUndefined();
  const encounter = new SurvivalEncounter(c);
  encounter.wave = maxEndlessWave;
  encounter.state = "intermission";
  encounter.nextWave();
  expect(encounter.wave).toBe(maxEndlessWave);
  expect(encounter.state).toBe("intermission");
  expect(() => endlessWave("salvage-yard", 1, Number.MAX_VALUE)).toThrow(
    RangeError,
  );
});

it("prioritizes defeat on the tick the last actor is eliminated", () => {
  const run = new SurvivalEncounter(
    campaignConfiguration("pumping-station", "normal", "rapid-carbine", true),
  );
  const player = { x: 0, z: 0 };
  while (run.pending) {
    run.advance(player, 0.4, dt);
    for (const enemy of run.enemies) enemy.health = 0;
  }
  run.advance(player, 0.4, dt);
  expect(run.eliminated).toBe(3);
  run.finish(player, 0);
  expect(run.state).toBe("defeat");
  expect(run.completedWaves).toBe(0);
});
