import { yard, type Point } from "../world/salvageYard";

export const weapon = Object.freeze({
  name: "Starter Pistol",
  damage: 25,
  capacity: 12,
  reserve: 60,
  cooldown: 0.25,
  reload: 1.5,
  range: 25,
  cost: 1,
});
export interface Damageable extends Point {
  id: string;
  radius: number;
  health: number;
}
if (
  ![weapon.damage, weapon.capacity, weapon.reserve, weapon.cost].every(
    (n) => Number.isSafeInteger(n) && n > 0,
  ) ||
  ![weapon.cooldown, weapon.reload, weapon.range].every(
    (n) => Number.isFinite(n) && n > 0,
  )
)
  throw Error("Invalid combat configuration");
function interval(origin: number, direction: number, min: number, max: number) {
  if (direction === 0)
    return origin < min || origin > max
      ? [Infinity, -Infinity]
      : [-Infinity, Infinity];
  const a = (min - origin) / direction,
    b = (max - origin) / direction;
  return [Math.min(a, b), Math.max(a, b)];
}
export function coverDistance(
  origin: Point,
  x: number,
  z: number,
  distance: number,
) {
  let closest = Infinity;
  for (const s of yard.solids) {
    const [ax, bx] = interval(
        origin.x,
        x,
        s.x - s.width / 2,
        s.x + s.width / 2,
      ),
      [az, bz] = interval(origin.z, z, s.z - s.depth / 2, s.z + s.depth / 2);
    const near = Math.max(0, ax, az);
    if (near <= Math.min(bx, bz, distance)) {
      distance = near;
      closest = near;
    }
  }
  return closest;
}
export function resolveShot(
  origin: Point,
  aim: Point,
  targets: Damageable | Damageable[],
) {
  const dx = aim.x - origin.x,
    dz = aim.z - origin.z,
    length = Math.hypot(dx, dz);
  if (!Number.isFinite(length) || length < 1e-7) return;
  const x = dx / length,
    z = dz / length;
  const [, exitX] = interval(origin.x, x, -yard.half, yard.half),
    [, exitZ] = interval(origin.z, z, -yard.half, yard.half);
  let distance = Math.min(weapon.range, exitX, exitZ);
  let kind: "miss" | "cover" | "target" = "miss";
  let targetId: string | undefined;
  for (const target of Array.isArray(targets) ? targets : [targets]) {
    const tx = target.x - origin.x,
      tz = target.z - origin.z,
      along = tx * x + tz * z,
      cross = tx * z - tz * x;
    const chord = target.radius ** 2 - cross ** 2;
    // Allow roundoff in the cross product at grazing contact.
    const tangentTolerance =
      8 * Number.EPSILON * Math.max(1, Math.abs(tx), Math.abs(tz));
    if (
      target.health > 0 &&
      Math.abs(cross) <= target.radius + tangentTolerance
    ) {
      const half = Math.sqrt(Math.max(0, chord)),
        near = Math.max(0, along - half);
      if (
        along + half >= 0 &&
        near <= distance &&
        (near < distance || targetId === undefined || target.id < targetId)
      ) {
        distance = near;
        kind = "target";
        targetId = target.id;
      }
    }
  }
  const cover = coverDistance(origin, x, z, distance);
  if (Number.isFinite(cover)) {
    distance = cover;
    kind = "cover";
    targetId = undefined;
  }
  return Object.freeze({
    x: origin.x,
    z: origin.z,
    dx: x,
    dz: z,
    endX: origin.x + x * distance,
    endZ: origin.z + z * distance,
    kind,
    targetId,
  });
}
type Hit = NonNullable<ReturnType<typeof resolveShot>>;
export class Combat {
  #mag: number = weapon.capacity;
  #reserve: number = weapon.reserve;
  readonly targets: Damageable[];
  constructor(target: Damageable | Damageable[]) {
    this.targets = Array.isArray(target) ? target : [target];
  }
  #cooldown = 0;
  #reload = 0;
  #serial = 0;
  #flash = 0;
  #shot?: Readonly<
    Hit & { id: number; damage: number; eliminated: boolean; targetId?: string }
  >;
  get state() {
    return {
      magazine: this.#mag,
      reserve: this.#reserve,
      health: this.targets[0]?.health ?? 0,
      cooldown: this.#cooldown,
      reload: this.#reload,
      flash: this.#flash,
      shot: this.#shot,
    };
  }
  supply(rounds: number) {
    if (!Number.isSafeInteger(rounds) || rounds <= 0) return false;
    const before = this.#reserve;
    this.#reserve = Math.min(120, before + rounds);
    return this.#reserve > before;
  }
  cancelTransientEffects() {
    this.#reload = 0;
    this.#flash = 0;
  }
  step(
    dt: number,
    origin: Point,
    fire?: Point,
    reload = false,
    damagePerShot: number = weapon.damage,
  ) {
    const advance = (v: number) => (v - dt < 1e-9 ? 0 : v - dt);
    this.#flash = advance(this.#flash);
    this.#cooldown = advance(this.#cooldown);
    if (this.#reload > 0) {
      this.#reload = advance(this.#reload);
      if (!this.#reload) {
        const count = Math.min(weapon.capacity - this.#mag, this.#reserve);
        this.#mag += count;
        this.#reserve -= count;
      }
    }
    if (reload && this.#mag < weapon.capacity && this.#reserve && !this.#reload)
      this.#reload = weapon.reload;
    if (!fire || this.#reload || this.#cooldown || this.#mag < weapon.cost)
      return;
    const hit = resolveShot(origin, fire, this.targets);
    if (!hit) return;
    this.#mag -= weapon.cost;
    this.#cooldown = weapon.cooldown;
    this.#flash = 0.12;
    const target = this.targets.find((t) => t.id === hit.targetId);
    const damage = target ? Math.min(target.health, damagePerShot) : 0;
    if (target) target.health -= damage;
    this.#shot = Object.freeze({
      ...hit,
      id: ++this.#serial,
      damage,
      eliminated: damage > 0 && target?.health === 0,
    });
  }
}
