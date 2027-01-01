export const graphicsQualities = ["low", "balanced", "enhanced"] as const;
export type GraphicsQuality = (typeof graphicsQualities)[number];
export const defaultGraphicsQuality: GraphicsQuality = "low";

export function isGraphicsQuality(value: unknown): value is GraphicsQuality {
  return value === "low" || value === "balanced" || value === "enhanced";
}

export function graphicsQualityLabel(value: GraphicsQuality) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
