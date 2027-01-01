import {
  defaultGraphicsQuality,
  isGraphicsQuality,
  type GraphicsQuality,
} from "../rendering/graphicsQuality";

export const graphicsPreferenceKey = "deadzone.graphics.v1";

export function readGraphicsQuality(storage: () => Pick<Storage, "getItem">) {
  try {
    const value = JSON.parse(
      storage().getItem(graphicsPreferenceKey) ?? "null",
    );
    if (value?.version === 1 && isGraphicsQuality(value.quality))
      return value.quality;
  } catch {
    // A fresh profile or denied storage uses the conservative preset.
  }
  return defaultGraphicsQuality;
}

export function saveGraphicsQuality(
  quality: GraphicsQuality,
  storage: () => Pick<Storage, "setItem">,
) {
  if (!isGraphicsQuality(quality)) return false;
  try {
    storage().setItem(
      graphicsPreferenceKey,
      JSON.stringify({ version: 1, quality }),
    );
    return true;
  } catch {
    return false;
  }
}
