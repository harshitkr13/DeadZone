import type { Projectiles } from "./projectiles";
import type { Point } from "../world/salvageYard";
import {
  mvpRun,
  starterPistol,
  type WeaponDefinition,
  type MapDefinition,
} from "../content/runConfiguration";

export const weapon = starterPistol;
export interface Damageable extends Point {
  id: string;
  radius: number;
  health: number;
}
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
  map: MapDefinition = mvpRun.map,
) {
  let closest = Infinity;
  for (const s of map.solids) {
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
  map: MapDefinition = mvpRun.map,
  definition: Pick<WeaponDefinition, "range"> = weapon,
) {
  const dx = aim.x - origin.x,
    dz = aim.z - origin.z,
    length = Math.hypot(dx, dz);
  if (!Number.isFinite(length) || length < 1e-7) return;
  const x = dx / length,
    z = dz / length;
  const [, exitX] = interval(origin.x, x, -map.half, map.half),
    [, exitZ] = interval(origin.z, z, -map.half, map.half);
  let distance = Math.min(definition.range, exitX, exitZ);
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
  const cover = coverDistance(origin, x, z, distance, map);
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
type Impact = Readonly<Hit & { damage: number; eliminated: boolean }>;
type Shot = Readonly<Impact & { id: number; impacts: readonly Impact[] }>;
export class Combat {
  #mag: number;
  #reserve: number;
  readonly targets: Damageable[];
  constructor(
    target: Damageable | Damageable[],
    readonly definition: WeaponDefinition = weapon,
    private readonly map: MapDefinition = mvpRun.map,
    private readonly projectiles?: Projectiles,
  ) {
    this.#mag = definition.capacity;
    this.#reserve = definition.reserve;
    this.targets = Array.isArray(target) ? target : [target];
  }
  #cooldown = 0;
  #reload = 0;
  #serial = 0;
  #empty = false;
  #loaded = false;
  #flash = 0;
  #shot?: Shot;
  #feedback: { shot: Shot; seconds: number }[] = [];
  get state() {
    return {
      magazine: this.#mag,
      empty: this.#empty,
      loaded: this.#loaded,
      reserve: this.#reserve,
      health: this.targets[0]?.health ?? 0,
      cooldown: this.#cooldown,
      reload: this.#reload,
      flash: this.#flash,
      shot: this.#shot,
      feedback: this.#feedback.map((entry) => entry.shot),
    };
  }
  supply(rounds: number) {
    if (!Number.isSafeInteger(rounds) || rounds <= 0) return false;
    const before = this.#reserve;
    this.#reserve = Math.min(this.definition.reserveCapacity, before + rounds);
    return this.#reserve > before;
  }
  clearShotFeedback() {
    this.#shot = undefined;
    this.#clearFlash();
  }
  #clearFlash() {
    this.#flash = 0;
    this.#feedback.length = 0;
  }
  cancelTransientEffects() {
    this.#reload = 0;
    this.#clearFlash();
  }
  step(
    dt: number,
    origin: Point,
    fire?: Point,
    reload = false,
    damagePerShot: number = this.definition.damage,
  ) {
    this.#loaded = false;
    this.#empty = false;
    const advance = (v: number) => (v - dt < 1e-9 ? 0 : v - dt);
    this.#flash = advance(this.#flash);
    for (const entry of this.#feedback) entry.seconds = advance(entry.seconds);
    while (this.#feedback.length && !this.#feedback[0].seconds)
      this.#feedback.shift();
    this.#cooldown = advance(this.#cooldown);
    if (this.#reload > 0) {
      this.#reload = advance(this.#reload);
      if (!this.#reload) {
        const count = Math.min(
          this.definition.capacity - this.#mag,
          this.#reserve,
        );
        this.#loaded = count > 0;
        this.#mag += count;
        this.#reserve -= count;
      }
    }
    if (
      reload &&
      this.#mag < this.definition.capacity &&
      this.#reserve &&
      !this.#reload
    )
      this.#reload = this.definition.reload;
    this.#empty =
      !!fire &&
      !this.#reload &&
      !this.#cooldown &&
      this.#mag < this.definition.cost;
    if (
      !fire ||
      this.#reload ||
      this.#cooldown ||
      this.#mag < this.definition.cost
    )
      return;
    const { firing, spread, range, projectileSpeed } = this.definition;
    let primary = resolveShot(
      origin,
      fire,
      firing === "projectile" ? [] : this.targets,
      this.map,
      this.definition,
    );
    if (!primary) return;
    const impacts: Impact[] = [];
    if (firing === "projectile") {
      if (
        !this.projectiles?.launch(origin, primary, {
          owner: "player",
          source: "player",
          speed: projectileSpeed!,
          remaining: range,
          damage: damagePerShot,
        })
      )
        return;
      primary = Object.freeze({
        ...primary,
        endX: origin.x,
        endZ: origin.z,
        kind: "miss",
        targetId: undefined,
      });
    } else {
      // Resolve the volley against pre-shot health, then apply in ray order.
      const hits = spread
        ? Array.from({ length: spread.rays }, (_, index) => {
            const angle =
              ((index / (spread.rays - 1) - 0.5) * spread.degrees * Math.PI) /
              180;
            const { dx, dz } = primary!;
            return resolveShot(
              origin,
              {
                x: origin.x + dx * Math.cos(angle) - dz * Math.sin(angle),
                z: origin.z + dx * Math.sin(angle) + dz * Math.cos(angle),
              },
              this.targets,
              this.map,
              this.definition,
            )!;
          })
        : [primary];
      for (const hit of hits) {
        const target =
          hit.targetId === undefined
            ? undefined
            : this.targets.find((t) => t.id === hit.targetId);
        const damage = target ? Math.min(target.health, damagePerShot) : 0;
        if (target) target.health -= damage;
        impacts.push(
          Object.freeze({
            ...hit,
            damage,
            eliminated: damage > 0 && target?.health === 0,
          }),
        );
      }
    }
    this.#mag -= this.definition.cost;
    this.#cooldown = this.definition.cooldown;
    this.#flash = this.definition.flashSeconds;
    this.#shot = Object.freeze({
      ...(impacts.find((hit) => hit.eliminated) ??
        impacts.find((hit) => hit.damage > 0) ??
        impacts[0] ?? { ...primary, damage: 0, eliminated: false }),
      id: ++this.#serial,
      impacts: Object.freeze(impacts),
    });
    this.#feedback.push({ shot: this.#shot, seconds: this.#flash });
    if (this.#feedback.length > 5) this.#feedback.shift();
  }
}
