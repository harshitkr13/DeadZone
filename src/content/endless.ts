import type { WaveDefinition } from "./runConfiguration";

export const endlessEnemyCapacity = 24;
export const maxEndlessWave = 1_000_000;
export const maxRunTicks = 1_000_000_000;

function population(mapId: string, wave: number) {
  if (wave % 10 === 0 && mapId !== "salvage-yard") return 1;
  return Math.min(endlessEnemyCapacity, 3 + Math.floor(0.75 * (wave - 1)));
}

export function endlessEliminations(mapId: string, wave: number) {
  const warmup = Math.min(30, wave);
  let total = 0;
  for (let i = 1; i <= warmup; i++) total += population(mapId, i);
  const remaining = wave - warmup;
  return (
    total +
    remaining * endlessEnemyCapacity -
    (mapId === "salvage-yard"
      ? 0
      : Math.floor(remaining / 10) * (endlessEnemyCapacity - 1))
  );
}

export function endlessWave(
  mapId: string,
  wave: number,
  intervalScale: number,
): WaveDefinition {
  const interval = Math.max(
    60,
    Math.round(Math.max(30, 90 - 2 * (wave - 1)) * intervalScale),
  );
  if (
    !["salvage-yard", "pumping-station", "freight-depot"].includes(mapId) ||
    !Number.isSafeInteger(wave) ||
    wave < 1 ||
    wave > maxEndlessWave ||
    !Number.isFinite(intervalScale) ||
    intervalScale <= 0 ||
    !Number.isSafeInteger(interval) ||
    interval > 1_000_000
  )
    throw RangeError("Invalid endless wave");
  const milestone = wave % 10 === 0;
  const count = population(mapId, wave);
  const pattern =
    milestone && mapId !== "salvage-yard"
      ? [mapId === "pumping-station" ? "warden" : "overlord"]
      : milestone
        ? ["charger", "brute", "spitter", "rusher", "brute", "pursuer"]
        : wave < 4
          ? ["pursuer", "rusher", "pursuer"]
          : wave < 7
            ? ["pursuer", "rusher", "brute", "spitter"]
            : ["pursuer", "rusher", "brute", "spitter", "charger"];
  return {
    id: "endless-wave-" + wave,
    groups: Array.from({ length: count }, (_, i) => ({
      enemyId: pattern[i % pattern.length],
      count: 1,
    })),
    maxAlive: Math.min(8, 2 + Math.floor(wave / 3), count),
    firstSpawnTicks: 90,
    // A spawn must always have time for its full warning.
    intervalTicks: interval,
    warningTicks: 60,
  };
}
