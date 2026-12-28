import { resolveShot, type Damageable } from "./combat";
import type { MapDefinition } from "../content/runConfiguration";
import type { Point } from "../world/salvageYard";

type Projectile = Point & {
  id: number;
  owner: "player" | "enemy";
  source: string;
  dx: number;
  dz: number;
  speed: number;
  remaining: number;
  damage: number;
};

export const projectileCapacity = 64;

export class Projectiles {
  #active: Projectile[] = [];
  #serial = 0;
  readonly impacts: {
    id: number;
    kind: "target" | "cover";
    owner: Projectile["owner"];
  }[] = [];

  constructor(private readonly map: MapDefinition) {}

  get snapshots() {
    return this.#active.map((p) => ({ ...p }));
  }

  launch(
    origin: Point,
    direction: Pick<Projectile, "dx" | "dz">,
    values: Omit<Projectile, "id" | "x" | "z" | "dx" | "dz">,
  ) {
    return this.launchPattern(origin, [direction], values);
  }

  launchPattern(
    origin: Point,
    directions: readonly Pick<Projectile, "dx" | "dz">[],
    values: Omit<Projectile, "id" | "x" | "z" | "dx" | "dz">,
  ) {
    if (
      !directions.length ||
      this.#active.length + directions.length > projectileCapacity ||
      !directions.every(({ dx, dz }) => {
        const length = Math.hypot(dx, dz);
        return Number.isFinite(length) && length > 0;
      }) ||
      ![values.speed, values.remaining, values.damage].every(
        (v) => Number.isFinite(v) && v > 0,
      ) ||
      ![origin.x, origin.z].every(
        (v) => Number.isFinite(v) && Math.abs(v) <= this.map.half,
      )
    )
      return false;
    for (const direction of directions) {
      const length = Math.hypot(direction.dx, direction.dz);
      this.#active.push({
        x: origin.x,
        z: origin.z,
        dx: direction.dx / length,
        dz: direction.dz / length,
        ...values,
        id: ++this.#serial,
      });
    }
    return true;
  }

  step(dt: number, targets: Damageable[], player: Damageable) {
    this.impacts.length = 0;
    let kept = 0;
    for (const p of this.#active) {
      const range = Math.min(p.speed * dt, p.remaining);
      if (range <= 0) continue;
      const hit = resolveShot(
        p,
        { x: p.x + p.dx, z: p.z + p.dz },
        p.owner === "player" ? targets : player,
        this.map,
        { range },
      );
      if (!hit) continue;
      if (hit.kind !== "miss")
        this.impacts.push({ id: p.id, kind: hit.kind, owner: p.owner });
      if (hit.kind === "target") {
        const target =
          p.owner === "player"
            ? targets.find((t) => t.id === hit.targetId)
            : player;
        if (target) target.health = Math.max(0, target.health - p.damage);
      } else if (
        hit.kind === "miss" &&
        range + 1e-9 < p.remaining &&
        !(p.dx > 0 && hit.endX >= this.map.half) &&
        !(p.dx < 0 && hit.endX <= -this.map.half) &&
        !(p.dz > 0 && hit.endZ >= this.map.half) &&
        !(p.dz < 0 && hit.endZ <= -this.map.half) &&
        Math.hypot(hit.endX - p.x, hit.endZ - p.z) + 1e-9 >= range
      ) {
        p.x = hit.endX;
        p.z = hit.endZ;
        p.remaining -= range;
        this.#active[kept++] = p;
      }
    }
    this.#active.length = kept;
  }

  clear() {
    this.#active.length = 0;
  }
}
