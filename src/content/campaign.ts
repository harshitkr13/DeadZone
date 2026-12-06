import {
  endlessEliminations,
  endlessWave,
  endlessEnemyCapacity,
} from "./endless";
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
  endless = false,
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
    ...(endless && {
      endless: {
        capacity: endlessEnemyCapacity,
        wave: (wave: number) => endlessWave(mapId, wave, difficulty.interval),
      },
    }),
    waves: endless
      ? [endlessWave(mapId, 1, difficulty.interval)]
      : waves.map((groups, i) => ({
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

export type StoredResult = Pick<
  RunOutcome,
  "completedWaves" | "eliminations" | "ticks"
> & {
  readonly mode: "campaign" | "endless";
  readonly mapId: string;
  readonly difficultyId: string;
  readonly weaponId: string;
};
export interface ProgressionRecords {
  readonly campaign: readonly StoredResult[];
  readonly endless: readonly StoredResult[];
}
const key = (mapId: string, difficultyId: string) => mapId + "/" + difficultyId;

export class CampaignSession {
  #campaign = new Map<string, StoredResult>();
  #endless = new Map<string, StoredResult>();
  #serial = 0;
  #active?: RunConfiguration;

  constructor(records?: ProgressionRecords) {
    for (const record of records?.campaign ?? [])
      this.#campaign.set(key(record.mapId, record.difficultyId), record);
    for (const record of records?.endless ?? [])
      this.#endless.set(key(record.mapId, record.difficultyId), record);
  }
  retire() {
    this.#active = undefined;
  }
  reset() {
    this.retire();
    this.#campaign.clear();
    this.#endless.clear();
  }
  records(): ProgressionRecords {
    const copy = ({
      mode,
      mapId,
      difficultyId,
      weaponId,
      completedWaves,
      eliminations,
      ticks,
    }: StoredResult): StoredResult => ({
      mode,
      mapId,
      difficultyId,
      weaponId,
      completedWaves,
      eliminations,
      ticks,
    });
    return {
      campaign: [...this.#campaign.values()].map(copy),
      endless: [...this.#endless.values()].map(copy),
    };
  }
  get completed() {
    return campaignMaps.every((map) => this.best(map.id));
  }
  canStartMap(id: string) {
    const index = campaignMaps.findIndex((map) => map.id === id);
    return (
      index === 0 || (index > 0 && !!this.best(campaignMaps[index - 1].id))
    );
  }
  canUseWeapon(id: string) {
    const index = previewWeapons.findIndex((weapon) => weapon.id === id);
    return index >= 0 && (index < 2 || !!this.best(campaignMaps[index - 2].id));
  }
  best(mapId: string) {
    for (let i = difficulties.length - 1; i >= 0; i--) {
      const record = this.#campaign.get(key(mapId, difficulties[i].id));
      if (record) return record;
    }
  }
  bestEndless(mapId: string, difficultyId: string) {
    return this.#endless.get(key(mapId, difficultyId));
  }

  prepare(
    mapId: string,
    difficultyId: string,
    weaponId: string,
    mode: StoredResult["mode"] = "campaign",
  ) {
    if (
      (mode !== "campaign" && mode !== "endless") ||
      !this.canStartMap(mapId) ||
      !this.canUseWeapon(weaponId) ||
      (mode === "endless" && !this.completed)
    )
      throw Error("Campaign selection is locked");
    const configuration = campaignConfiguration(
      mapId,
      difficultyId,
      weaponId,
      mode === "endless",
    );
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
        const completedBefore = this.completed;
        const result = Object.freeze({
          ...outcome,
          id: ++this.#serial,
          mode,
          mapId,
          weaponId,
          difficultyId,
        });
        const recordId = key(mapId, difficultyId);
        const records = mode === "endless" ? this.#endless : this.#campaign;
        const best = records.get(recordId);
        const qualifies =
          mode === "campaign"
            ? result.outcome === "victory" &&
              result.completedWaves === configuration.waves.length &&
              result.eliminations === configuration.pickupCapacity
            : result.outcome === "wave-clear" &&
              result.eliminations ===
                endlessEliminations(mapId, result.completedWaves);
        const changed =
          qualifies &&
          (!best ||
            result.completedWaves > best.completedWaves ||
            (result.completedWaves === best.completedWaves &&
              result.ticks < best.ticks));
        if (changed) records.set(recordId, result);
        return {
          result,
          changed,
          unlocked: [
            ...campaignMaps
              .filter(
                (map, i) => !previouslyUnlocked[i] && this.canStartMap(map.id),
              )
              .map((map) => map.name),
            ...previewWeapons
              .filter(
                (weapon, i) =>
                  !previousWeapons[i] && this.canUseWeapon(weapon.id),
              )
              .map((weapon) => weapon.name),
            ...(!completedBefore && this.completed ? ["Endless"] : []),
          ],
        };
      },
    };
  }
}
