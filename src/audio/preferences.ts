export const audioDefaults = {
  master: 55,
  music: 35,
  effects: 70,
  mute: false,
};
export type Levels = typeof audioDefaults;
const key = "deadzone.audio.v1";
export function readAudio(storage: () => Pick<Storage, "getItem">): Levels {
  const value = { ...audioDefaults };
  try {
    const raw = JSON.parse(storage().getItem(key) ?? "null");
    if (raw?.version === 1) {
      for (const k of ["master", "music", "effects"] as const)
        if (Number.isInteger(raw[k]) && raw[k] >= 0 && raw[k] <= 100)
          value[k] = raw[k];
      if (typeof raw.mute === "boolean") value.mute = raw.mute;
    }
  } catch {
    /* Defaults apply when storage is unavailable. */
  }
  return value;
}
export function saveAudio(
  levels: Levels,
  storage: () => Pick<Storage, "setItem">,
) {
  try {
    storage().setItem(key, JSON.stringify({ ...levels, version: 1 }));
    return true;
  } catch {
    return false;
  }
}
