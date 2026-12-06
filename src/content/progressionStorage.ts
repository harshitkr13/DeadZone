import {
  campaignMaps,
  difficulties,
  type ProgressionRecords,
  type StoredResult,
} from "./campaign";
import { previewWeapons } from "./contentPreview";
import { endlessEliminations, maxEndlessWave, maxRunTicks } from "./endless";

export const progressionKey = "deadzone.progression";
export const saveVersion = 1;
export const maxSaveCharacters = 8192;

type StoragePort = Pick<Storage, "getItem" | "setItem" | "removeItem">;
export type SaveStatus =
  | "empty"
  | "saved"
  | "unsaved"
  | "unavailable"
  | "incompatible"
  | "recovered"
  | "reset";
const defaults = (): ProgressionRecords => ({ campaign: [], endless: [] });
function objectWith(
  value: unknown,
  fields: readonly string[],
): value is Record<string, unknown> {
  return (
    !!value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === fields.length &&
    fields.every((key) => Object.hasOwn(value, key))
  );
}
function integer(value: unknown, min: number, max: number): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= min &&
    value <= max
  );
}
function newer(raw: string | null) {
  if (raw === null) return false;
  if (raw.length > maxSaveCharacters) return true;
  try {
    const value = JSON.parse(raw);
    return integer(value?.version, saveVersion + 1, Number.MAX_SAFE_INTEGER);
  } catch {
    return false;
  }
}

export function decodeProgression(raw: string): ProgressionRecords {
  if (raw.length > maxSaveCharacters) throw Error("Oversized save");
  const value: unknown = JSON.parse(raw);
  if (
    !objectWith(value, ["version", "campaign", "endless"]) ||
    value.version !== saveVersion
  )
    throw Error("Invalid save envelope");
  function records(entries: unknown, mode: StoredResult["mode"]) {
    if (!Array.isArray(entries) || entries.length > 9)
      throw Error("Invalid record count");
    const seen = new Set<string>();
    return entries.map((record): StoredResult => {
      if (
        !objectWith(record, [
          "mode",
          "mapId",
          "difficultyId",
          "weaponId",
          "completedWaves",
          "eliminations",
          "ticks",
        ]) ||
        record.mode !== mode
      )
        throw Error("Invalid result fields");
      const {
        mapId,
        difficultyId,
        weaponId,
        completedWaves,
        eliminations,
        ticks,
      } = record;
      const map = campaignMaps.findIndex((item) => item.id === mapId);
      if (
        map < 0 ||
        typeof mapId !== "string" ||
        typeof difficultyId !== "string" ||
        typeof weaponId !== "string" ||
        !difficulties.some((item) => item.id === difficultyId) ||
        !previewWeapons.some((item) => item.id === weaponId) ||
        !integer(completedWaves, 1, maxEndlessWave) ||
        !integer(eliminations, 1, 24 * maxEndlessWave) ||
        !integer(ticks, completedWaves * 90, maxRunTicks)
      )
        throw Error("Invalid result value");
      if (
        mode === "campaign"
          ? completedWaves !== 10 || eliminations !== [60, 55, 68][map]
          : eliminations !== endlessEliminations(mapId, completedWaves)
      )
        throw Error("Inconsistent result totals");
      const key = mapId + "/" + difficultyId;
      if (seen.has(key)) throw Error("Duplicate result");
      seen.add(key);
      return Object.freeze({
        mode,
        mapId,
        difficultyId,
        weaponId,
        completedWaves,
        eliminations,
        ticks,
      });
    });
  }
  const campaign = records(value.campaign, "campaign");
  const endless = records(value.endless, "endless");
  const cleared = campaignMaps.map((map) =>
    campaign.some((record) => record.mapId === map.id),
  );
  if (
    (cleared[1] && !cleared[0]) ||
    (cleared[2] && !cleared[1]) ||
    (endless.length && !cleared.every(Boolean)) ||
    campaign.some(
      (record) =>
        (record.weaponId === "scattergun" && !cleared[0]) ||
        (record.weaponId === "pulse-launcher" && !cleared[1]),
    )
  )
    throw Error("Missing progression prerequisite");
  return { campaign, endless };
}

export class ProgressionStorage {
  status: SaveStatus = "empty";
  #protected = false;
  #pending?: string;
  get canRetry() {
    return this.#pending !== undefined && !this.#protected;
  }
  constructor(private readonly storage: () => StoragePort) {}
  load() {
    let raw: string | null;
    try {
      raw = this.storage().getItem(progressionKey);
    } catch {
      this.status = "unavailable";
      return defaults();
    }
    if (raw === null) {
      this.status = "empty";
      return defaults();
    }
    if (newer(raw)) {
      this.#protected = true;
      this.status = "incompatible";
      return defaults();
    }
    try {
      const records = decodeProgression(raw);
      this.status = "saved";
      return records;
    } catch {
      this.status = "recovered";
      return defaults();
    }
  }
  #change(write: (storage: StoragePort) => void, success: "saved" | "reset") {
    if (this.#protected) return false;
    try {
      const storage = this.storage();
      if (newer(storage.getItem(progressionKey))) {
        this.#protected = true;
        this.status = "incompatible";
        return false;
      }
      write(storage);
      this.status = success;
      return true;
    } catch {
      this.status = "unsaved";
      return false;
    }
  }
  save(records: ProgressionRecords) {
    const data = JSON.stringify({ version: saveVersion, ...records });
    if (data.length > maxSaveCharacters) {
      this.status = "unsaved";
      return false;
    }
    if (this.#protected) return false;
    this.#pending = data;
    return this.retry();
  }
  retry() {
    const data = this.#pending;
    if (data === undefined || this.#protected) return false;
    const saved = this.#change(
      (storage) => storage.setItem(progressionKey, data),
      "saved",
    );
    if (saved || this.#protected) this.#pending = undefined;
    return saved;
  }
  reset() {
    this.#pending = undefined;
    return this.#change(
      (storage) => storage.removeItem(progressionKey),
      "reset",
    );
  }
}
