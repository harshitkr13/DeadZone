export interface Point {
  x: number;
  z: number;
}
export interface Solid extends Point {
  id: string;
  width: number;
  depth: number;
  height: number;
  kind: "crate" | "barrier" | "wall";
}
export const yard = Object.freeze({
  half: 20,
  spawn: Object.freeze({ x: 0, z: 0 }),
  solids: Object.freeze(
    (
      [
        {
          id: "receiving",
          x: -5,
          z: -3,
          width: 4,
          depth: 2,
          height: 1.5,
          kind: "crate",
        },
        {
          id: "receiving-stack",
          x: -8,
          z: -3,
          width: 2,
          depth: 2,
          height: 2,
          kind: "crate",
        },
        {
          id: "sorting-rail",
          x: 5,
          z: 2,
          width: 1,
          depth: 7,
          height: 0.8,
          kind: "barrier",
        },
        {
          id: "north-bay",
          x: 0,
          z: -10,
          width: 8,
          depth: 1,
          height: 1.6,
          kind: "wall",
        },
        {
          id: "south-bay",
          x: -4,
          z: 9,
          width: 7,
          depth: 1,
          height: 1.2,
          kind: "wall",
        },
        {
          id: "outbound",
          x: 10,
          z: 8,
          width: 3,
          depth: 3,
          height: 1.5,
          kind: "crate",
        },
      ] satisfies Solid[]
    ).map((s) => Object.freeze(s)),
  ),
});

// Sweep one axis against the rounded rectangle formed by expanding each solid
// by the player radius. The orthogonal distance determines the circular chord.
export function move(
  start: Point,
  dx: number,
  dz: number,
  radius: number,
  half: number,
  solids: readonly Solid[],
): Point {
  const result = { x: start.x, z: start.z };
  for (const axis of ["x", "z"] as const) {
    const other = axis === "x" ? "z" : "x";
    const from = result[axis];
    let to = Math.max(
      -half + radius,
      Math.min(half - radius, from + (axis === "x" ? dx : dz)),
    );
    for (const s of solids) {
      const gap = Math.max(
        0,
        Math.abs(result[other] - s[other]) -
          (axis === "x" ? s.depth : s.width) / 2,
      );
      if (gap >= radius - 1e-10) continue;
      const extent =
        (axis === "x" ? s.width : s.depth) / 2 +
        Math.sqrt(radius * radius - gap * gap);
      const low = s[axis] - extent,
        high = s[axis] + extent;
      if (to > from && from <= low + 1e-10) to = Math.min(to, low);
      if (to < from && from >= high - 1e-10) to = Math.max(to, high);
    }
    result[axis] = to;
  }
  return result;
}
export function validateWorld(
  world: { half: number; spawn: Point; solids: readonly Solid[] },
  radius: number,
) {
  const { half, spawn, solids } = world;
  if (
    ![half, radius, spawn.x, spawn.z].every(Number.isFinite) ||
    radius <= 0 ||
    Math.max(Math.abs(spawn.x), Math.abs(spawn.z)) + radius > half
  )
    throw Error("Invalid arena or spawn");
  const ids = new Set<string>();
  for (const s of solids) {
    const gx = Math.max(0, Math.abs(spawn.x - s.x) - s.width / 2),
      gz = Math.max(0, Math.abs(spawn.z - s.z) - s.depth / 2);
    if (
      !s.id ||
      ids.has(s.id) ||
      ![s.x, s.z, s.width, s.depth, s.height].every(Number.isFinite) ||
      Math.min(s.width, s.depth, s.height) <= 0 ||
      Math.abs(s.x) + s.width / 2 > half ||
      Math.abs(s.z) + s.depth / 2 > half ||
      Math.hypot(gx, gz) < radius
    )
      throw Error("Invalid solid " + s.id);
    ids.add(s.id);
  }
}
