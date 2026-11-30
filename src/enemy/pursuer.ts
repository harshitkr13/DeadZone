import {
  mvpRun,
  pursuer,
  type EnemyProfile,
  type MapDefinition,
} from "../content/runConfiguration";
import { move, type Point } from "../world/salvageYard";
import { coverDistance } from "../combat/combat";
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
  mode: "chase" | "windup" | "recovery" | "dead" = "chase";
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
      radius: this.radius,
      facing: this.facing,
      mode: this.mode,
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
  ) {
    if (this.health <= 0) {
      this.mode = "dead";
      this.timer = 0;
      this.#route.length = 0;
      return 0;
    }
    const { definition: tuning, grid, damage } = this.profile;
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
        this.mode = "recovery";
        this.timer = tuning.recovery;
        return reachable ? damage : 0;
      }
      this.mode = "chase";
      this.timer = 0;
    }
    if (reachable) {
      this.facing = Math.atan2(dx, dz);
      this.mode = "windup";
      this.timer = tuning.windup;
      return 0;
    }
    this.#refresh = Math.max(0, this.#refresh - dt);
    const goal = grid.index(player);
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
    const blocked = (point: Point) =>
      neighbors.some(
        (other) =>
          other !== this &&
          other.health > 0 &&
          Math.hypot(other.x - point.x, other.z - point.z) <
            other.radius + this.radius,
      );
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
