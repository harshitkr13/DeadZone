import type { Projectiles } from "../combat/projectiles";
import {
  mvpRun,
  pursuer,
  type EnemyProfile,
  type MapDefinition,
} from "../content/runConfiguration";
import { move, type Point } from "../world/salvageYard";
import { coverDistance, resolveShot } from "../combat/combat";
export const tuning = Object.freeze({ ...pursuer, cell: mvpRun.map.cellSize });
const defaultProfile = mvpRun.waves[0].schedule[0];
export const grid = defaultProfile.grid;
export class Pursuer {
  constructor(
    readonly id = "pursuer-1",
    position: Point = mvpRun.map.enemySpawns[0],
    private readonly profile: EnemyProfile = defaultProfile,
    private readonly map: MapDefinition = mvpRun.map,
  ) {
    this.radius = profile.definition.radius;
    this.health = profile.definition.health;
    this.x = position.x;
    this.z = position.z;
  }
  readonly radius: number;
  x: number;
  z: number;
  health: number;
  facing = 0;
  mode: "chase" | "windup" | "recovery" | "dash" | "dead" = "chase";
  attack: "contact" | "charge" | "shockwave" | "aimed" | "radial" | undefined;
  timer = 0;
  searches = 0;
  expanded = 0;
  #route: Point[] = [];
  #next = 0;
  #refresh = 0;
  #goal = -1;
  get snapshot() {
    return {
      id: this.id,
      x: this.x,
      z: this.z,
      health: this.health,
      maxHealth: this.profile.definition.health,
      name: this.profile.definition.name,
      archetype: this.profile.definition.id,
      radius: this.radius,
      facing: this.facing,
      mode: this.mode,
      attack: this.attack,
      timer: this.timer,
      searches: this.searches,
      expanded: this.expanded,
    };
  }
  step(
    dt: number,
    player: Point,
    playerRadius: number,
    allowSearch = true,
    neighbors: readonly Pursuer[] = [],
    projectiles?: Projectiles,
  ) {
    if (this.health <= 0) {
      this.mode = "dead";
      this.timer = 0;
      this.#route.length = 0;
      return 0;
    }
    const { definition: tuning, grid, damage } = this.profile;
    const blocked = (point: Point) =>
      neighbors.some(
        (other) =>
          other !== this &&
          other.health > 0 &&
          Math.hypot(other.x - point.x, other.z - point.z) <
            other.radius + this.radius,
      );
    if (this.mode === "dash" && tuning.charge) {
      const length = tuning.charge.speed * Math.min(dt, this.timer);
      const dx = Math.sin(this.facing),
        dz = Math.cos(this.facing);
      const intended = { x: this.x + dx * length, z: this.z + dz * length };
      const end = move(
        this,
        dx * length,
        dz * length,
        this.radius,
        this.map.half,
        this.map.solids,
      );
      const travel = Math.hypot(end.x - this.x, end.z - this.z);
      const clipped = Math.hypot(end.x - intended.x, end.z - intended.z) > 1e-9;
      const hit =
        !clipped &&
        travel > 0 &&
        resolveShot(
          this,
          end,
          {
            ...player,
            id: "player",
            health: 1,
            radius: this.radius + playerRadius,
          },
          this.map,
          { range: travel },
        );
      const hitPlayer = !!hit && hit.kind === "target";
      const crowded = blocked(end);
      if (!clipped && !crowded && !hitPlayer) {
        this.x = end.x;
        this.z = end.z;
      }
      this.timer = Math.max(0, this.timer - dt);
      if (clipped || crowded || hitPlayer || this.timer <= 1e-9) {
        this.mode = "recovery";
        this.timer = tuning.recovery;
        this.#next = this.#route.length;
      }
      return hitPlayer && !crowded ? damage : 0;
    }
    const dx = player.x - this.x,
      dz = player.z - this.z,
      dist = Math.hypot(dx, dz);
    const reachable =
      dist <= tuning.reach &&
      (dist === 0 ||
        coverDistance(this, dx / dist, dz / dist, dist, this.map) === Infinity);
    if (this.mode === "windup" || this.mode === "recovery") {
      this.timer = Math.max(0, this.timer - dt);
      if (this.timer > 1e-9) return 0;
      if (this.mode === "windup") {
        if (tuning.charge && (!tuning.shockwave || this.attack === "charge")) {
          this.mode = "dash";
          this.timer = tuning.charge.duration;
          return 0;
        }
        this.mode = "recovery";
        this.timer = tuning.recovery;
        if (tuning.shockwave) {
          const shock = this.attack === "shockwave";
          const radius = shock
            ? tuning.shockwave.radius
            : tuning.shockwave.contactReach;
          const amount = shock
            ? tuning.shockwave.damage
            : tuning.shockwave.contactDamage;
          return reachable && dist <= radius
            ? amount * (damage / tuning.damage)
            : 0;
        }
        if (tuning.burst && tuning.ranged) {
          const radial = this.attack === "radial";
          const offsets = radial
            ? Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4)
            : [-0.15, 0, 0.15];
          projectiles?.launchPattern(
            this,
            offsets.map((angle) => ({
              dx: Math.sin(this.facing + angle),
              dz: Math.cos(this.facing + angle),
            })),
            {
              source: this.id,
              owner: "enemy",
              speed: tuning.ranged.speed,
              remaining: tuning.burst.range,
              damage: radial
                ? tuning.burst.damage * (damage / tuning.damage)
                : damage,
            },
          );
          return 0;
        }
        if (tuning.ranged) {
          if (reachable && dist > 1e-9)
            projectiles?.launch(
              this,
              { dx: dx / dist, dz: dz / dist },
              {
                source: this.id,
                owner: "enemy",
                speed: tuning.ranged.speed,
                remaining: tuning.reach,
                damage,
              },
            );
          return 0;
        }
        return reachable ? damage : 0;
      }
      this.mode = "chase";
      this.timer = 0;
    }
    let destination = player;
    let retreat = false;
    if (tuning.ranged && dist < tuning.ranged.near && dist > 0) {
      const away = { x: this.x - (2 * dx) / dist, z: this.z - (2 * dz) / dist };
      if (grid.walkable(grid.index(away))) {
        destination = away;
        retreat = true;
      }
    }
    if (
      reachable &&
      !retreat &&
      (!tuning.ranged || dist <= tuning.ranged.far)
    ) {
      this.facing = Math.atan2(dx, dz);
      this.mode = "windup";
      this.timer = tuning.windup;
      if (tuning.shockwave) {
        if (
          dist <= tuning.shockwave.contactReach &&
          this.attack !== "contact"
        ) {
          this.attack = "contact";
          this.timer = tuning.shockwave.contactWindup;
        } else if (
          dist <= tuning.shockwave.radius &&
          this.attack !== "shockwave"
        ) {
          this.attack = "shockwave";
          this.timer = tuning.shockwave.windup;
        } else {
          this.attack = "charge";
        }
      } else if (tuning.burst) {
        this.attack = this.attack === "aimed" ? "radial" : "aimed";
        if (this.attack === "radial") this.timer = tuning.burst.windup;
      }
      return 0;
    }
    this.#refresh = Math.max(0, this.#refresh - dt);
    const goal = grid.index(destination);
    if (
      allowSearch &&
      this.#refresh <= 1e-9 &&
      (goal !== this.#goal || this.#next >= this.#route.length)
    ) {
      const start = grid.index(this),
        result = grid.route(start, goal);
      this.searches++;
      this.expanded = result.expanded;
      this.#route = result.path;
      this.#next = 0;
      this.#goal = goal;
      this.#refresh = tuning.refresh;
      // Rejoin the current cell center before making a new grid turn.
      if (this.#route.length) this.#route.unshift(grid.center(start));
    }
    const waypoint = this.#route[this.#next];
    if (!waypoint) return 0;
    const wx = waypoint.x - this.x,
      wz = waypoint.z - this.z,
      len = Math.hypot(wx, wz);
    if (len < 1e-9) {
      this.#next++;
      return 0;
    }
    const fraction = Math.min(1, (tuning.speed * dt) / len);
    const p = move(
      this,
      wx * fraction,
      wz * fraction,
      this.radius,
      this.map.half,
      this.map.solids,
    );
    if (Math.hypot(p.x - player.x, p.z - player.z) < this.radius + playerRadius)
      return 0;
    if (Math.hypot(p.x - this.x, p.z - this.z) < 1e-10) {
      this.#next = this.#route.length;
      return 0;
    }
    if (blocked(p)) {
      // A short lateral step can clear an occupied waypoint. Replan from an open cell.
      for (const sign of [1, -1]) {
        const side = move(
          this,
          -wz * fraction * sign,
          wx * fraction * sign,
          this.radius,
          this.map.half,
          this.map.solids,
        );
        if (
          blocked(side) ||
          !grid.walkable(grid.index(side)) ||
          Math.hypot(side.x - player.x, side.z - player.z) <
            this.radius + playerRadius ||
          Math.hypot(side.x - this.x, side.z - this.z) < 1e-9
        )
          continue;
        this.facing = Math.atan2(side.x - this.x, side.z - this.z);
        this.x = side.x;
        this.z = side.z;
        this.#next = this.#route.length;
        break;
      }
      return 0;
    }
    this.facing = Math.atan2(wx, wz);
    this.x = p.x;
    this.z = p.z;
    if (fraction === 1) this.#next++;
    return 0;
  }
}
