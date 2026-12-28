export const preferenceKey = "deadzone.interface.v1";
export const defaults = { reducedMotion: false, largeHud: false };
export type Preferences = typeof defaults;

export function readPreferences(
  storage: () => Pick<Storage, "getItem">,
): Preferences {
  try {
    const value = JSON.parse(storage().getItem(preferenceKey) ?? "null");
    if (
      value?.version === 1 &&
      typeof value.largeHud === "boolean" &&
      typeof value.reducedMotion === "boolean"
    )
      return { largeHud: value.largeHud, reducedMotion: value.reducedMotion };
  } catch {
    /* Private browsing and invalid data use defaults. */
  }
  return { ...defaults };
}
export function savePreferences(
  value: Preferences,
  storage: () => Pick<Storage, "setItem">,
) {
  try {
    storage().setItem(preferenceKey, JSON.stringify({ ...value, version: 1 }));
    return true;
  } catch {
    return false;
  }
}
