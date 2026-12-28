import { NavigationGrid } from "../../src/enemy/navigation";
import { expect, it } from "vitest";
import { CampaignSession, campaignMaps } from "../../src/content/campaign";
import { coverDistance } from "../../src/combat/combat";
import { bossPreview, previewWeapons } from "../../src/content/contentPreview";
import {
  PlayerWorldSimulation,
  type Command,
  type Player,
  type RunOutcome,
} from "../../src/simulation/playerWorldSimulation";
import type { RunConfiguration } from "../../src/content/runConfiguration";
import { move } from "../../src/world/salvageYard";
import {
  decodeProgression,
  ProgressionStorage,
} from "../../src/content/progressionStorage";

const dt = 1 / 60;
const idle = { right: 0, forward: 0, sprint: false };

// A fixed map gives the test driver the same path until either cell changes.
class DriverGrid extends NavigationGrid {
  private previous?: {
    start: number;
    goal: number;
    route: ReturnType<NavigationGrid["route"]>;
  };
  override route(start: number, goal: number) {
    if (this.previous?.start === start && this.previous.goal === goal)
      return this.previous.route;
    const route = super.route(start, goal);
    this.previous = { start, goal, route };
    return route;
  }
}

function command(
  p: Player,
  c: RunConfiguration,
  grid: NavigationGrid,
): Command {
  const alive = p.enemies
    .filter((e) => e.health > 0)
    .map((e) => ({ e, d: Math.hypot(e.x - p.x, e.z - p.z) }))
    .sort((a, b) => a.d - b.d);
  const visible = alive.find(
    ({ e, d }) =>
      d > 0 &&
      coverDistance(p, (e.x - p.x) / d, (e.z - p.z) / d, d, c.map) === Infinity,
  );
  if (p.run.state === "intermission") {
    const shop =
      p.run.currency >= 5 && p.run.damageLevel < 2
        ? "damage"
        : p.run.currency >= 3 && p.health < 100
          ? "heal"
          : p.run.currency >= 2 &&
              p.combat.reserve < c.weapon.reserveCapacity / 2
            ? "ammo"
            : "next";
    return {
      ...idle,
      shop,
      reload: p.combat.magazine < c.weapon.capacity && p.combat.reserve > 0,
    };
  }
  const { weapon } = c;
  const minimumEliminations = c.endless || c.waves.length === 10 ? 2 : 1;
  const target =
    visible &&
    (p.run.eliminated >= minimumEliminations || visible.d < 1.24) &&
    visible.d <= (weapon.firing === "spread" ? 8.5 : weapon.range)
      ? visible.e
      : undefined;
  const boss = alive.find(
    ({ e }) => e.archetype === "warden" || e.archetype === "overlord",
  );
  const reach =
    weapon.firing === "spread"
      ? boss?.e.archetype === "overlord"
        ? 2.8
        : 4.5
      : 7;
  let movement = idle;
  const ranged =
    weapon.firing === "spread"
      ? alive.find(
          ({ e }) =>
            e.archetype === "spitter" &&
            p.run.eliminated >= minimumEliminations,
        )
      : undefined;
  const threat =
    boss ??
    ranged ??
    (weapon.firing === "spread" &&
    !target &&
    p.run.eliminated >= minimumEliminations
      ? alive[0]
      : undefined);
  if (
    threat &&
    (threat.e.archetype !== "warden" || p.run.eliminated >= minimumEliminations)
  ) {
    const { e, d } = threat;
    const projectiles = p.projectiles.filter(
      (b) => b.owner === "enemy" && Math.hypot(b.x - p.x, b.z - p.z) < 5,
    );
    const desired =
      e.archetype === "warden"
        ? weapon.firing === "spread"
          ? 3.5
          : 5.4
        : reach;
    const behindCover =
      coverDistance(p, (e.x - p.x) / d, (e.z - p.z) / d, d, c.map) !== Infinity;
    const approach = behindCover
      ? grid.route(grid.index(p), grid.index(e)).path[0]
      : undefined;
    let best = -Infinity;
    for (const right of [-1, 0, 1])
      for (const forward of [-1, 0, 1]) {
        const scale = (0.7 * Math.SQRT1_2) / (Math.hypot(right, forward) || 1);
        const next = move(
          p,
          (right - forward) * scale,
          (-right - forward) * scale,
          0.4,
          c.map.half,
          c.map.solids,
        );
        const distance = Math.hypot(next.x - e.x, next.z - e.z);
        let score =
          -Math.abs(distance - desired) - 0.025 * Math.hypot(next.x, next.z);
        if (approach)
          score = -Math.hypot(next.x - approach.x, next.z - approach.z);
        if (e.archetype === "warden" && e.mode === "windup") {
          if (e.attack === "shockwave") score += distance - d;
          if (e.attack === "contact") score += distance - d;
        }
        for (const bolt of projectiles) {
          const dx = next.x - bolt.x,
            dz = next.z - bolt.z;
          const along = dx * bolt.dx + dz * bolt.dz;
          if (along > 0 && along < 2.4)
            score -= Math.max(0, 1 - Math.abs(dx * bolt.dz - dz * bolt.dx)) * 8;
        }
        if (score > best) {
          best = score;
          movement = {
            right,
            forward,
            sprint:
              weapon.firing === "spread" && d > desired + 1 && p.stamina > 25,
          };
        }
      }
  }
  if (!threat && !target && alive.length && Math.hypot(p.x, p.z) > 1) {
    const route = grid.route(grid.index(p), grid.index(c.map.spawn));
    const waypoint = route.path[0] ?? c.map.spawn;
    const dx = waypoint.x - p.x,
      dz = waypoint.z - p.z;
    movement = {
      right: Math.sign(dx - dz),
      forward: Math.sign(-dx - dz),
      sprint: false,
    };
    if (Math.abs(dx) > 2 * Math.abs(dz))
      movement = {
        right: Math.sign(dx),
        forward: -Math.sign(dx),
        sprint: false,
      };
    if (Math.abs(dz) > 2 * Math.abs(dx))
      movement = {
        right: -Math.sign(dz),
        forward: -Math.sign(dz),
        sprint: false,
      };
  }
  return { ...movement, fire: target, reload: !p.combat.magazine };
}
function play(
  c: RunConfiguration,
  until?: (p: Player) => boolean,
  checkpoint?: (result: RunOutcome) => void,
) {
  const sim = new PlayerWorldSimulation(dt, c);
  expect(sim.player).toMatchObject({
    health: 100,
    stamina: 100,
    projectiles: [],
    combat: { magazine: c.weapon.capacity, reserve: c.weapon.reserve },
    run: { wave: 1, currency: 0, damageLevel: 0, pickups: [] },
  });
  const grid = new DriverGrid(c.map, c.map.cellSize, 0.4);
  let emergency = false;
  for (let t = 0; t < 65000; t++) {
    const p = sim.player;
    if (p.run.state === "victory" || p.run.state === "defeat" || until?.(p))
      break;
    const intent = command(p, c, grid);
    sim.step(intent);
    if (intent.reload && !p.combat.reserve && !p.combat.magazine)
      emergency ||= sim.player.combat.reserve > 0;
    if (checkpoint) {
      const outcome = sim.takeOutcome();
      if (outcome) checkpoint(outcome);
    }
  }
  return { sim, emergency };
}

it.each([
  ["pumping-station", 0],
  ["freight-depot", 0],
  ["pumping-station", 2],
  ["freight-depot", 2],
  ["freight-depot", 3],
] as const)(
  "clears the %s boss preview with weapon index %s",
  (site, index) => {
    const c = bossPreview(site, previewWeapons[index]);
    const { sim, emergency } = play(c);
    const p = sim.player;
    expect(
      p.run,
      JSON.stringify({
        name: c.weapon.name,
        hp: p.health,
        x: p.x,
        z: p.z,
        foes: p.enemies.map((e) => [e.archetype, e.health, e.x, e.z]),
        ticks: sim.ticks,
        ammo: p.combat.magazine + p.combat.reserve,
      }),
    ).toMatchObject({ state: "victory", eliminated: 7 });
    expect(p.run.damageLevel).toBeGreaterThan(0);
    if (index === 2 && site === "freight-depot") expect(emergency).toBe(true);
  },
);

it.each([
  ["easy", [0, 2, 3]],
  ["hard", [1, 1, 1]],
] as const)("earns all campaign unlocks on %s", (difficulty, loads) => {
  const session = new CampaignSession();
  for (const [i, map] of campaignMaps.entries()) {
    const run = session.prepare(
      map.id,
      difficulty,
      previewWeapons[loads[i]].id,
    );
    run.activate();
    const { sim } = play(run.configuration);
    const p = sim.player;
    expect(
      p.run,
      JSON.stringify({
        map: map.id,
        name: run.configuration.weapon.name,
        hp: p.health,
        x: p.x,
        z: p.z,
        foes: p.enemies.map((e) => [e.archetype, e.health, e.x, e.z]),
        ticks: sim.ticks,
        ammo: p.combat.magazine + p.combat.reserve,
      }),
    ).toMatchObject({
      state: "victory",
      eliminated: run.configuration.pickupCapacity,
    });
    expect(run.finish(sim.takeOutcome()!)?.changed).toBe(true);
  }
  expect(session.completed).toBe(true);
  let saved: string | null = null;
  const store = new ProgressionStorage(() => ({
    getItem: () => saved,
    setItem: (_key, value) => {
      saved = value;
    },
    removeItem: () => {
      saved = null;
    },
  }));
  expect(store.save(session.records())).toBe(true);
  const restored = new CampaignSession(decodeProgression(saved!));
  expect(restored.canUseWeapon("pulse-launcher")).toBe(true);
  expect(restored.completed).toBe(true);
  if (difficulty === "easy") {
    let writes = 0;
    const storage = new ProgressionStorage(() => ({
      getItem: () => saved,
      setItem: (_key, value) => {
        writes++;
        saved = value;
      },
      removeItem: () => {
        saved = null;
      },
    }));
    const run = restored.prepare(
      "salvage-yard",
      "easy",
      "rapid-carbine",
      "endless",
    );
    run.activate();
    const { sim } = play(
      run.configuration,
      (p) => p.run.wave === 11,
      (result) => {
        expect(run.finish(result)?.changed).toBe(true);
        expect(storage.save(restored.records())).toBe(true);
        expect(run.finish(result)).toBeUndefined();
      },
    );
    expect(sim.player.run).toMatchObject({
      state: "active",
      wave: 11,
      completedWaves: 10,
      pickups: [],
    });
    expect(writes).toBe(10);
    const hydrated = new CampaignSession(storage.load());
    expect(hydrated.bestEndless("salvage-yard", "easy")?.completedWaves).toBe(
      10,
    );
    const replay = hydrated.prepare(
      "salvage-yard",
      "easy",
      "rapid-carbine",
      "endless",
    );
    replay.activate();
    play(
      replay.configuration,
      (p) => p.run.completedWaves === 1,
      (result) => {
        expect(replay.finish(result)?.changed).toBe(false);
      },
    );
    expect(hydrated.bestEndless("salvage-yard", "easy")?.completedWaves).toBe(
      10,
    );
    hydrated.reset();
    expect(storage.reset()).toBe(true);
    expect(storage.load()).toEqual({ campaign: [], endless: [] });
  }
});
