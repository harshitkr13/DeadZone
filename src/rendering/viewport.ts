export function cameraBounds(width: number, height: number, scale = 1) {
  if (![width, height].every((value) => Number.isFinite(value) && value > 0))
    return null;
  const aspect = width / height;
  // A six-unit square projects to at most 6 * sqrt(2) units across.
  const halfWidth = 5 * Math.max(1, aspect) * scale;
  const halfHeight = 5 * Math.max(1, 1 / aspect) * scale;
  if (!Number.isFinite(halfWidth) || !Number.isFinite(halfHeight)) return null;
  return {
    left: -halfWidth,
    right: halfWidth,
    top: halfHeight,
    bottom: -halfHeight,
  };
}
export function pixelRatio(value: number, cap = 2) {
  return Math.min(Number.isFinite(value) && value > 0 ? value : 1, cap);
}
