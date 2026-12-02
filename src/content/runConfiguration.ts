import { NavigationGrid } from "../enemy/navigation";
import {
  yard,
  validateWorld,
  type Point,
  type Solid,
} from "../world/salvageYard";

export interface MapDefinition {
  readonly id: string;
  readonly name: string;
  readonly half: number;
  readonly spawn: Readonly<Point>;
  readonly solids: readonly Readonly<Solid>[];
  readonly enemySpawns: readonly Readonly<Point>[];
  readonly cellSize: number;
  readonly cameraInset: number;
}

export interface WeaponDefinition {
  readonly id: string;
  readonly name: string;
  readonly firing:
    "semi-auto-hitscan" | "auto-hitscan" | "spread" | "projectile";
  readonly spread?: { readonly rays: number; readonly degrees: number };
  readonly projectileSpeed?: number;
  readonly resupply?: {
    readonly purchase: number;
    readonly emergency: number;
    readonly damageIncrease: number;
  };
  readonly damage: number;
  readonly capacity: number;
  readonly reserve: number;
  readonly reserveCapacity: number;
  readonly cooldown: number;
  readonly reload: number;
  readonly range: number;
  readonly cost: number;
  readonly flashSeconds: number;
}

export interface EnemyDefinition {
  readonly id: string;
  readonly name: string;
  readonly behavior: "pursuit" | "ranged" | "charge";
  readonly ranged?: {
    readonly near: number;
    readonly far: number;
    readonly speed: number;
  };
  readonly shockwave?: {
    readonly radius: number;
    readonly damage: number;
    readonly windup: number;
    readonly contactReach: number;
    readonly contactDamage: number;
    readonly contactWindup: number;
  };
  readonly burst?: {
    readonly damage: number;
    readonly range: number;
    readonly windup: number;
  };
  readonly charge?: { readonly speed: number; readonly duration: number };
  readonly health: number;
  readonly speed: number;
  readonly radius: number;
  readonly damage: number;
  readonly reach: number;
  readonly windup: number;
  readonly recovery: number;
  readonly refresh: number;
}

export interface WaveDefinition {
  readonly id: string;
  readonly groups: readonly {
    readonly enemyId: string;
    readonly count: number;
  }[];
  readonly maxAlive: number;
  readonly warningTicks?: number;
  readonly firstSpawnTicks: number;
  readonly intervalTicks: number;
}

export interface EconomyDefinition {
  readonly reward: number;
  readonly pickupRadius: number;
  readonly ammoPrice: number;
  readonly ammoRounds: number;
  readonly healPrice: number;
  readonly healAmount: number;
  readonly damagePrice: number;
  readonly damageIncrease: number;
  readonly damageLevels: number;
  readonly emergencyRounds: number;
}

export interface RunDefinition {
  readonly endless?: {
    readonly capacity: number;
    readonly wave: (number: number) => WaveDefinition;
  };
  readonly map: MapDefinition;
  readonly weapon: WeaponDefinition;
  readonly enemies: readonly EnemyDefinition[];
  readonly waves: readonly WaveDefinition[];
  readonly economy: EconomyDefinition;
  readonly difficulty: {
    readonly id: string;
    readonly enemyDamageScale: number;
  };
}

export const playerRadius = 0.4;
export const starterPistol = Object.freeze({
  id: "starter-pistol",
  name: "Starter Pistol",
  firing: "semi-auto-hitscan",
  damage: 25,
  capacity: 12,
  reserve: 60,
  reserveCapacity: 120,
  cooldown: 0.25,
  reload: 1.5,
  range: 25,
  cost: 1,
  flashSeconds: 0.12,
} satisfies WeaponDefinition);
export const pursuer = Object.freeze({
  id: "pursuer",
  name: "Pursuer",
  behavior: "pursuit",
  health: 100,
  speed: 2.8,
  radius: 0.4,
  damage: 15,
  reach: 1.2,
  windup: 0.5,
  recovery: 0.8,
  refresh: 0.25,
} satisfies EnemyDefinition);
export const mvpDefinition: RunDefinition = {
  map: {
    ...yard,
    id: "salvage-yard",
    name: "Salvage Yard",
    cellSize: 0.5,
    cameraInset: 1.8,
    enemySpawns: [
      { x: 7.25, z: 1.25 },
      { x: -12.25, z: 6.25 },
      { x: 12.25, z: -8.25 },
      { x: -9.25, z: -13.25 },
      { x: 2.25, z: 13.25 },
      { x: -14.25, z: -1.25 },
    ],
  },
  weapon: starterPistol,
  enemies: [pursuer],
  waves: [2, 4, 6].map((count, index) => ({
    id: "wave-" + (index + 1),
    groups: [{ enemyId: pursuer.id, count }],
    maxAlive: count,
    firstSpawnTicks: index === 0 ? 0 : 1,
    intervalTicks: index === 0 ? 240 : 120,
  })),
  economy: {
    reward: 5,
    pickupRadius: 1.25,
    ammoPrice: 2,
    ammoRounds: 24,
    healPrice: 3,
    healAmount: 40,
    damagePrice: 5,
    damageIncrease: 10,
    damageLevels: 2,
    emergencyRounds: 6,
  },
  difficulty: { id: "baseline", enemyDamageScale: 1 },
};

export interface EnemyProfile {
  readonly definition: EnemyDefinition;
  readonly grid: NavigationGrid;
  readonly damage: number;
}

function positive(value: number) {
  return Number.isFinite(value) && value > 0;
}
function integer(value: number, min = 1, max = 1000000) {
  return Number.isSafeInteger(value) && value >= min && value <= max;
}

function nonblank(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function entries(value: unknown, min: number, max: number) {
  return (
    Array.isArray(value) &&
    integer(value.length, min, max) &&
    Array.from(value).every(
      (entry) =>
        entry !== null && typeof entry === "object" && !Array.isArray(entry),
    )
  );
}

export class RunConfiguration {
  readonly map: MapDefinition;
  readonly weapon: WeaponDefinition;
  readonly economy: EconomyDefinition;
  readonly difficulty: RunDefinition["difficulty"];
  readonly waves: readonly Readonly<{
    id: string;
    schedule: readonly EnemyProfile[];
    maxAlive: number;
    warningTicks?: number;
    firstSpawnTicks: number;
    intervalTicks: number;
  }>[];
  readonly endless?: (wave: number) => RunConfiguration["waves"][number];
  readonly profiles: readonly EnemyProfile[];
  readonly enemyCapacity: number;
  readonly pickupCapacity: number;

  constructor(definition: RunDefinition) {
    if (!definition || typeof definition !== "object")
      throw Error("Missing run definition");
    const { map, weapon, enemies, waves, economy, difficulty } = definition;
    if (
      !map ||
      !nonblank(map.id) ||
      !nonblank(map.name) ||
      !positive(map.half) ||
      !positive(map.cellSize) ||
      !Number.isFinite(map.cameraInset) ||
      map.cameraInset < 0 ||
      map.cameraInset >= map.half ||
      !entries(map.enemySpawns, 1, 64) ||
      !entries(map.solids, 0, 128)
    )
      throw Error("Invalid map definition");
    const spawnIds = new Set<string>();
    for (const spawn of map.enemySpawns) {
      const key = spawn.x + ":" + spawn.z;
      if (spawnIds.has(key)) throw Error("Duplicate enemy spawn");
      spawnIds.add(key);
    }
    if (
      map.solids.some(
        (s) =>
          !nonblank(s.id) || !["crate", "barrier", "wall"].includes(s.kind),
      )
    )
      throw Error("Invalid map obstacle");
    this.map = Object.freeze({
      ...map,
      spawn: Object.freeze({ ...map.spawn }),
      solids: Object.freeze(map.solids.map((s) => Object.freeze({ ...s }))),
      enemySpawns: Object.freeze(
        map.enemySpawns.map((p) => Object.freeze({ ...p })),
      ),
    });
    validateWorld(this.map, playerRadius);
    if (
      !weapon ||
      !nonblank(weapon.id) ||
      !nonblank(weapon.name) ||
      !["semi-auto-hitscan", "auto-hitscan", "spread", "projectile"].includes(
        weapon.firing,
      ) ||
      (weapon.firing === "spread"
        ? !weapon.spread ||
          !integer(weapon.spread.rays, 2, 9) ||
          !positive(weapon.spread.degrees) ||
          weapon.spread.degrees >= 180
        : weapon.spread !== undefined) ||
      (weapon.firing === "projectile"
        ? !positive(weapon.projectileSpeed ?? 0)
        : weapon.projectileSpeed !== undefined) ||
      (weapon.resupply !== undefined &&
        (!weapon.resupply ||
          !integer(weapon.resupply.purchase, 1, weapon.reserveCapacity) ||
          !integer(weapon.resupply.emergency, 1, weapon.reserveCapacity) ||
          !integer(weapon.resupply.damageIncrease))) ||
      ![
        weapon.damage,
        weapon.cooldown,
        weapon.reload,
        weapon.range,
        weapon.flashSeconds,
      ].every(positive) ||
      !integer(weapon.capacity) ||
      !integer(weapon.reserveCapacity) ||
      !integer(weapon.reserve, 0, weapon.reserveCapacity) ||
      weapon.cost !== 1
    )
      throw Error("Invalid weapon definition");
    this.weapon = Object.freeze({
      ...weapon,
      ...(weapon.spread && { spread: Object.freeze({ ...weapon.spread }) }),
      ...(weapon.resupply && {
        resupply: Object.freeze({ ...weapon.resupply }),
      }),
    });
    if (
      !difficulty ||
      !nonblank(difficulty.id) ||
      !positive(difficulty.enemyDamageScale)
    )
      throw Error("Invalid difficulty definition");
    this.difficulty = Object.freeze({ ...difficulty });
    if (
      !economy ||
      !positive(economy.pickupRadius) ||
      ![
        economy.reward,
        economy.ammoPrice,
        economy.ammoRounds,
        economy.healPrice,
        economy.healAmount,
        economy.damagePrice,
        economy.damageIncrease,
        economy.damageLevels,
        economy.emergencyRounds,
      ].every((n) => integer(n)) ||
      (weapon.resupply?.emergency ?? economy.emergencyRounds) >
        weapon.reserveCapacity ||
      !positive(
        weapon.damage +
          (weapon.resupply?.damageIncrease ?? economy.damageIncrease) *
            economy.damageLevels,
      )
    )
      throw Error("Invalid economy definition");
    this.economy = Object.freeze({ ...economy });
    if (!entries(enemies, 1, 16)) throw Error("Invalid enemy count");
    const profiles = new Map<string, EnemyProfile>();
    const grids = new Map<number, NavigationGrid>();
    let gridCells = 0;
    for (const enemy of enemies) {
      const damage = enemy.damage * difficulty.enemyDamageScale;
      if (
        !nonblank(enemy.id) ||
        !nonblank(enemy.name) ||
        profiles.has(enemy.id) ||
        !["pursuit", "ranged", "charge"].includes(enemy.behavior) ||
        (enemy.behavior === "ranged"
          ? !enemy.ranged ||
            ![enemy.ranged.near, enemy.ranged.far, enemy.ranged.speed].every(
              positive,
            ) ||
            enemy.ranged.near >= enemy.ranged.far ||
            enemy.ranged.far > enemy.reach
          : enemy.ranged !== undefined) ||
        (enemy.behavior === "charge"
          ? !enemy.charge ||
            ![enemy.charge.speed, enemy.charge.duration].every(positive)
          : enemy.charge !== undefined) ||
        (enemy.shockwave !== undefined &&
          (enemy.behavior !== "charge" ||
            ![
              enemy.shockwave.radius,
              enemy.shockwave.damage,
              enemy.shockwave.windup,
              enemy.shockwave.contactDamage,
              enemy.shockwave.contactReach,
              enemy.shockwave.contactWindup,
            ].every(positive))) ||
        (enemy.burst !== undefined &&
          (enemy.behavior !== "ranged" ||
            ![enemy.burst.damage, enemy.burst.range, enemy.burst.windup].every(
              positive,
            ))) ||
        ![
          enemy.health,
          enemy.speed,
          enemy.radius,
          enemy.damage,
          enemy.reach,
          enemy.windup,
          enemy.recovery,
          enemy.refresh,
          damage,
        ].every(positive)
      )
        throw Error("Invalid or duplicate enemy definition");
      let grid = grids.get(enemy.radius);
      if (!grid) {
        const size = (2 * this.map.half) / this.map.cellSize;
        if (!integer(size, 1, 512) || gridCells + size ** 2 > 1_048_576)
          throw Error("Invalid navigation capacity");
        gridCells += size ** 2;
        grid = new NavigationGrid(this.map, map.cellSize, enemy.radius);
        for (const spawn of this.map.enemySpawns) {
          validateWorld({ ...this.map, spawn }, enemy.radius);
          if (
            !grid.walkable(grid.index(spawn)) ||
            Math.hypot(spawn.x - map.spawn.x, spawn.z - map.spawn.z) <
              Math.max(5, enemy.radius + playerRadius)
          )
            throw Error("Invalid enemy spawn");
        }
        Object.freeze(grid);
        grids.set(enemy.radius, grid);
      }
      profiles.set(
        enemy.id,
        Object.freeze({
          definition: Object.freeze({
            ...enemy,
            ...(enemy.ranged && { ranged: Object.freeze({ ...enemy.ranged }) }),
            ...(enemy.shockwave && {
              shockwave: Object.freeze({ ...enemy.shockwave }),
            }),
            ...(enemy.burst && { burst: Object.freeze({ ...enemy.burst }) }),
            ...(enemy.charge && { charge: Object.freeze({ ...enemy.charge }) }),
          }),
          grid,
          damage,
        }),
      );
    }
    const resolveWave = (wave: WaveDefinition) => {
      if (
        !wave ||
        !nonblank(wave.id) ||
        (wave.warningTicks !== undefined &&
          (!integer(wave.warningTicks) ||
            wave.warningTicks > wave.firstSpawnTicks ||
            wave.warningTicks > wave.intervalTicks)) ||
        !integer(wave.firstSpawnTicks, 0) ||
        !integer(wave.intervalTicks) ||
        !entries(wave.groups, 1, 64)
      )
        throw Error("Invalid or duplicate wave definition");
      const schedule: EnemyProfile[] = [];
      for (const { enemyId, count } of wave.groups) {
        const profile = profiles.get(enemyId);
        if (!profile || !integer(count, 1, 64 - schedule.length))
          throw Error("Invalid wave enemy group");
        for (let i = 0; i < count; i++) schedule.push(profile);
      }
      if (!integer(wave.maxAlive, 1, schedule.length))
        throw Error("Invalid encounter capacity");
      return Object.freeze({
        id: wave.id,
        schedule: Object.freeze(schedule),
        maxAlive: wave.maxAlive,
        warningTicks: wave.warningTicks,
        firstSpawnTicks: wave.firstSpawnTicks,
        intervalTicks: wave.intervalTicks,
      });
    };
    if (!entries(waves, 1, 32)) throw Error("Invalid wave count");
    this.waves = Object.freeze(waves.map(resolveWave));
    const total = this.waves.reduce(
      (sum, wave) => sum + wave.schedule.length,
      0,
    );
    if (
      total > 512 ||
      new Set(this.waves.map((wave) => wave.id)).size !== this.waves.length
    )
      throw Error("Invalid or duplicate wave definition");
    this.profiles = Object.freeze([...profiles.values()]);
    const endless = definition.endless;
    if (endless) {
      const { capacity, wave } = endless;
      if (
        !integer(capacity, 1, 64) ||
        this.waves.length !== 1 ||
        typeof wave !== "function" ||
        this.waves[0].schedule.length > capacity
      )
        throw Error("Invalid endless configuration");
      this.endless = (number) => {
        const resolved = resolveWave(wave(number));
        if (resolved.schedule.length > capacity)
          throw Error("Invalid endless encounter capacity");
        return resolved;
      };
    }
    this.enemyCapacity =
      endless?.capacity ??
      Math.max(...this.waves.map((wave) => wave.schedule.length));
    this.pickupCapacity = endless?.capacity ?? total;
    Object.freeze(this);
  }
}

export const mvpRun = new RunConfiguration(mvpDefinition);
