import { pumpingStation, freightDepot } from "../world/industrialMaps";
import {
  mvpDefinition,
  RunConfiguration,
  starterPistol,
  pursuer,
  type WeaponDefinition,
  type EnemyDefinition,
} from "./runConfiguration";

export const previewWeapons = [
  starterPistol,
  {
    ...starterPistol,
    id: "rapid-carbine",
    name: "Rapid Carbine",
    firing: "auto-hitscan",
    damage: 12,
    capacity: 30,
    reserve: 120,
    reserveCapacity: 240,
    cooldown: 0.1,
    reload: 2,
    range: 30,
    resupply: { purchase: 48, emergency: 15, damageIncrease: 4 },
  },
  {
    ...starterPistol,
    id: "scattergun",
    name: "Scattergun",
    firing: "spread",
    damage: 12,
    capacity: 6,
    reserve: 36,
    reserveCapacity: 72,
    cooldown: 0.75,
    reload: 2.5,
    range: 12,
    spread: { rays: 5, degrees: 24 },
    resupply: { purchase: 12, emergency: 3, damageIncrease: 2 },
  },
  {
    ...starterPistol,
    id: "pulse-launcher",
    name: "Pulse Launcher",
    firing: "projectile",
    damage: 75,
    capacity: 4,
    reserve: 20,
    reserveCapacity: 40,
    cooldown: 1,
    reload: 2.5,
    range: 30,
    projectileSpeed: 14,
    resupply: { purchase: 8, emergency: 2, damageIncrease: 15 },
  },
] as const satisfies readonly WeaponDefinition[];

export const previewEnemies = [
  pursuer,
  {
    ...pursuer,
    id: "rusher",
    name: "Rusher",
    health: 60,
    speed: 4.6,
    radius: 0.3,
    damage: 8,
    reach: 1,
    windup: 0.25,
    recovery: 0.6,
  },
  {
    ...pursuer,
    id: "brute",
    name: "Brute",
    health: 250,
    speed: 1.6,
    radius: 0.65,
    damage: 30,
    reach: 1.6,
    windup: 0.9,
    recovery: 1.2,
  },
  {
    ...pursuer,
    id: "spitter",
    name: "Spitter",
    behavior: "ranged",
    health: 80,
    speed: 2.2,
    radius: 0.4,
    damage: 12,
    reach: 12,
    windup: 0.65,
    recovery: 1.2,
    ranged: { near: 5, far: 8, speed: 8 },
  },
  {
    ...pursuer,
    id: "charger",
    name: "Charger",
    behavior: "charge",
    health: 140,
    speed: 2.5,
    radius: 0.45,
    damage: 20,
    reach: 4.5,
    windup: 0.8,
    recovery: 1.5,
    charge: { speed: 8, duration: 0.5 },
  },
] as const satisfies readonly EnemyDefinition[];

const groups = [
  [
    ["pursuer", 1],
    ["rusher", 1],
  ],
  [
    ["pursuer", 1],
    ["rusher", 1],
    ["brute", 1],
    ["spitter", 1],
  ],
  [
    ["pursuer", 2],
    ["rusher", 1],
    ["brute", 1],
    ["spitter", 1],
    ["charger", 1],
  ],
] as const;

export function previewRun(weapon: WeaponDefinition) {
  return new RunConfiguration({
    ...mvpDefinition,
    weapon,
    enemies: previewEnemies,
    waves: mvpDefinition.waves.map((wave, i) => ({
      ...wave,
      groups: groups[i].map(([enemyId, count]) => ({ enemyId, count })),
    })),
  });
}

export const warden: EnemyDefinition = {
  ...pursuer,
  id: "warden",
  name: "The Warden",
  behavior: "charge",
  health: 800,
  radius: 0.9,
  speed: 1.8,
  damage: 30,
  reach: 4.6,
  windup: 1,
  recovery: 1.5,
  charge: { speed: 6.5, duration: 0.65 },
  shockwave: {
    radius: 3,
    damage: 20,
    windup: 1.1,
    contactReach: 1.8,
    contactDamage: 25,
    contactWindup: 0.8,
  },
};
export const overlord: EnemyDefinition = {
  ...pursuer,
  id: "overlord",
  name: "The Overlord",
  behavior: "ranged",
  health: 1000,
  radius: 0.8,
  speed: 2,
  damage: 18,
  reach: 16,
  windup: 0.8,
  recovery: 1.4,
  ranged: { near: 7, far: 11, speed: 7 },
  burst: { damage: 12, range: 18, windup: 1.2 },
};
export function bossPreview(
  site: "pumping-station" | "freight-depot",
  weapon: WeaponDefinition,
) {
  const station = site === "pumping-station";
  const boss = station ? warden : overlord;
  const schedule = [
    ["pursuer", station ? "rusher" : "spitter"],
    [station ? "pursuer" : "rusher", "brute", "spitter", "charger"],
    [boss.id],
  ];
  return new RunConfiguration({
    ...mvpDefinition,
    map: station ? pumpingStation : freightDepot,
    weapon,
    enemies: [...previewEnemies, boss],
    waves: mvpDefinition.waves.map((wave, index) => ({
      ...wave,
      firstSpawnTicks: 90,
      maxAlive: schedule[index].length,
      warningTicks: 60,
      groups: schedule[index].map((enemyId) => ({ enemyId, count: 1 })),
    })),
  });
}
