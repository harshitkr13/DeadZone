import {
  previewEnemies,
  previewWeapons,
  warden,
  overlord,
} from "./contentPreview";
import {
  mvpDefinition,
  RunConfiguration,
  type EnemyDefinition,
} from "./runConfiguration";
import { pumpingStation, freightDepot } from "../world/industrialMaps";
import {
  claimRunOutcome,
  type RunOutcome,
} from "../simulation/playerWorldSimulation";

export const difficulties = Object.freeze([
  Object.freeze({
    id: "easy",
    name: "Easy",
    health: 0.8,
    damage: 0.7,
    interval: 1.2,
    reward: 6,
  }),
  Object.freeze({
    id: "normal",
    name: "Normal",
    health: 1,
    damage: 1,
    interval: 1,
    reward: 5,
  }),
  Object.freeze({
    id: "hard",
    name: "Hard",
    health: 1.25,
    damage: 1.3,
    interval: 0.85,
    reward: 5,
  }),
] as const);

export const campaignMaps = [
  mvpDefinition.map,
  pumpingStation,
  freightDepot,
] as const;
const schedules = [
  [
    [2, 0, 0, 0, 0],
    [3, 0, 0, 0, 0],
    [3, 1, 0, 0, 0],
    [3, 2, 0, 0, 0],
    [4, 2, 0, 0, 0],
    [3, 2, 1, 0, 0],
    [4, 2, 0, 1, 0],
    [4, 2, 1, 1, 0],
    [4, 3, 1, 1, 0],
    [4, 2, 2, 1, 1],
  ],
  [
    [2, 1, 0, 0, 0],
    [2, 2, 0, 0, 0],
    [3, 1, 1, 0, 0],
    [2, 2, 0, 1, 0],
    [3, 2, 1, 0, 0],
    [3, 2, 1, 1, 0],
    [3, 2, 1, 0, 1],
    [3, 2, 2, 1, 0],
    [4, 2, 1, 1, 1],
  ],
  [
    [2, 1, 0, 1, 0],
    [2, 2, 0, 1, 0],
    [2, 2, 1, 1, 0],
    [3, 2, 0, 2, 0],
    [3, 2, 1, 1, 0],
    [3, 2, 1, 1, 1],
    [3, 2, 1, 2, 1],
    [4, 2, 2, 1, 1],
    [4, 3, 1, 2, 1],
  ],
] as const;
const enemyIds = ["pursuer", "rusher", "brute", "spitter", "charger"] as const;
const intervals = [300, 280, 260, 240, 225, 210, 195, 180, 165, 150];
const round = (value: number) => Math.max(1, Math.round(value));

export function campaignConfiguration(
  mapId: string,
  difficultyId: string,
  weaponId: string,
) {
  const index = campaignMaps.findIndex((map) => map.id === mapId);
  const difficulty = difficulties.find((preset) => preset.id === difficultyId);
  const weapon = previewWeapons.find((entry) => entry.id === weaponId);
  if (index < 0 || !difficulty || !weapon)
    throw Error("Invalid campaign selection");
  const boss = index === 1 ? warden : index === 2 ? overlord : undefined;
  const enemies = (boss ? [...previewEnemies, boss] : [...previewEnemies]).map(
    (enemy): EnemyDefinition => {
      const definition: EnemyDefinition = enemy;
      const scaleDamage = (damage: number) => round(damage * difficulty.damage);
      return {
        ...definition,
        health: round(enemy.health * difficulty.health),
        damage: scaleDamage(enemy.damage),
        ...(definition.shockwave && {
          shockwave: {
            ...definition.shockwave,
            damage: scaleDamage(definition.shockwave.damage),
            contactDamage: scaleDamage(definition.shockwave.contactDamage),
          },
        }),
        ...(definition.burst && {
          burst: {
            ...definition.burst,
            damage: scaleDamage(definition.burst.damage),
          },
        }),
      };
    },
  );
  const waves = schedules[index].map((counts) =>
    enemyIds.flatMap((enemyId, i) =>
      counts[i] ? [{ enemyId: enemyId as string, count: counts[i] }] : [],
    ),
  );
  if (boss) waves.push([{ enemyId: boss.id, count: 1 }]);
  return new RunConfiguration({
    ...mvpDefinition,
    map: campaignMaps[index],
    weapon,
    enemies,
    // Definitions above already contain effective damage for every attack.
    difficulty: { id: difficulty.id, enemyDamageScale: 1 },
    economy: { ...mvpDefinition.economy, reward: difficulty.reward },
    waves: waves.map((groups, i) => ({
      id: "campaign-wave-" + (i + 1),
      groups,
      maxAlive: Math.min(
        index === 0 ? 6 : 8,
        groups.reduce((total, group) => total + group.count, 0),
      ),
      firstSpawnTicks: 90,
      intervalTicks: round(intervals[i] * difficulty.interval),
      warningTicks: 60,
    })),
  });
}

export interface CampaignResult extends RunOutcome {
  readonly id: number;
  readonly mode: "campaign";
  readonly mapId: string;
  readonly weaponId: string;
  readonly difficultyId: string;
}

export class CampaignSession {
  #best = new Map<string, CampaignResult>();
  #serial = 0;
  #active?: RunConfiguration;

  retire() {
    this.#active = undefined;
  }

  get completed() {
    return this.#best.size === campaignMaps.length;
  }
  canStartMap(id: string) {
    const index = campaignMaps.findIndex((map) => map.id === id);
    return (
      index === 0 || (index > 0 && this.#best.has(campaignMaps[index - 1].id))
    );
  }
  canUseWeapon(id: string) {
    const index = previewWeapons.findIndex((weapon) => weapon.id === id);
    return (
      index >= 0 && (index < 2 || this.#best.has(campaignMaps[index - 2].id))
    );
  }
  best(mapId: string) {
    return this.#best.get(mapId);
  }

  prepare(mapId: string, difficultyId: string, weaponId: string) {
    if (!this.canStartMap(mapId) || !this.canUseWeapon(weaponId))
      throw Error("Campaign selection is locked");
    const configuration = campaignConfiguration(mapId, difficultyId, weaponId);
    let activated = false;
    return {
      configuration,
      activate: () => {
        if (activated) return;
        activated = true;
        this.#active = configuration;
      },
      finish: (outcome: RunOutcome) => {
        if (
          this.#active !== configuration ||
          !claimRunOutcome(outcome, configuration)
        )
          return;
        const previouslyUnlocked = campaignMaps.map((map) =>
          this.canStartMap(map.id),
        );
        const previousWeapons = previewWeapons.map((weapon) =>
          this.canUseWeapon(weapon.id),
        );
        const result = Object.freeze({
          ...outcome,
          id: ++this.#serial,
          mode: "campaign" as const,
          mapId,
          weaponId,
          difficultyId,
        });
        if (
          result.outcome === "victory" &&
          result.completedWaves === configuration.waves.length &&
          result.eliminations === configuration.pickupCapacity
        ) {
          const best = this.#best.get(mapId);
          const rank = (id: string) =>
            difficulties.findIndex((preset) => preset.id === id);
          if (
            !best ||
            rank(difficultyId) > rank(best.difficultyId) ||
            (difficultyId === best.difficultyId && result.ticks < best.ticks)
          )
            this.#best.set(mapId, result);
        }
        return {
          result,
          unlocked: [
            ...campaignMaps.filter(
              (map, i) => !previouslyUnlocked[i] && this.canStartMap(map.id),
            ),
            ...previewWeapons.filter(
              (weapon, i) =>
                !previousWeapons[i] && this.canUseWeapon(weapon.id),
            ),
          ].map((item) => item.name),
        };
      },
    };
  }
}
