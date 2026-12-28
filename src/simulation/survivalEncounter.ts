import { maxEndlessWave } from "../content/endless";
import type { Projectiles } from "../combat/projectiles";
import { Pursuer } from "../enemy/pursuer";
import { mvpRun, type RunConfiguration } from "../content/runConfiguration";
import type { Point } from "../world/salvageYard";

export class SurvivalEncounter {
  enemies: Pursuer[] = [];
  pickups: { id: string; x: number; z: number }[] = [];
  state: "active" | "intermission" | "victory" | "defeat" = "active";
  wave = 1;
  completedWaves = 0;
  #definition: RunConfiguration["waves"][number];
  pending: number;
  currency = 0;
  damageLevel = 0;
  shopMessage = "";
  eliminated = 0;
  #serial = 0;
  #spawnTicks: number;
  #turn = 0;
  warning: Point | undefined;

  constructor(readonly config: RunConfiguration = mvpRun) {
    const first = config.waves[0];
    this.#definition = first;
    this.pending = first.schedule.length;
    this.#spawnTicks = first.firstSpawnTicks;
    if (first.firstSpawnTicks === 0) {
      this.enemies.push(this.makeEnemy(config.map.enemySpawns[0]));
      this.pending--;
      this.#spawnTicks = first.intervalTicks;
    }
  }
  // Only count down a reserved entry. Capacity and blocked lanes can defer other spawns.
  get warningTicksRemaining() {
    return this.warning ? this.#spawnTicks : 0;
  }

  private makeEnemy(position: Point) {
    const profile =
      this.#definition.schedule[
        this.#definition.schedule.length - this.pending
      ];
    return new Pursuer(
      profile.definition.id + "-" + ++this.#serial,
      position,
      profile,
      this.config.map,
    );
  }

  advance(
    player: Point,
    radius: number,
    dt: number,
    projectiles?: Projectiles,
  ) {
    let damage = 0;
    if (this.state !== "active") return damage;
    if (this.pending && this.#spawnTicks > 0) this.#spawnTicks--;
    if (
      this.pending &&
      this.#spawnTicks <= (this.#definition.warningTicks ?? 0) &&
      this.enemies.filter((e) => e.health > 0).length <
        this.#definition.maxAlive
    ) {
      const spawnPoints = this.config.map.enemySpawns;
      const profile =
        this.#definition.schedule[
          this.#definition.schedule.length - this.pending
        ];
      const enemyRadius = profile.definition.radius;
      const isSafe = (p: Point) =>
        Math.hypot(p.x - player.x, p.z - player.z) >=
          Math.max(5, radius + enemyRadius) &&
        this.enemies.every(
          (e) =>
            !e.health ||
            Math.hypot(e.x - p.x, e.z - p.z) >= e.radius + enemyRadius,
        );
      let point = this.warning;
      if (!point || !isSafe(point)) {
        point = undefined;
        for (let offset = 0; offset < spawnPoints.length; offset++) {
          const candidate =
            spawnPoints[(this.#serial + offset) % spawnPoints.length];
          if (isSafe(candidate)) {
            point = candidate;
            break;
          }
        }
      }
      if (this.#definition.warningTicks && (!point || point !== this.warning)) {
        this.warning = point;
        this.#spawnTicks = this.#definition.warningTicks;
      }
      if (this.#spawnTicks === 0) {
        this.warning = undefined;
        if (point) {
          this.enemies.push(this.makeEnemy(point));
          this.pending--;
        }
        this.#spawnTicks = point ? this.#definition.intervalTicks : 15;
      }
    }
    const n = this.enemies.length;
    let nextTurn = this.#turn;
    let granted = false;
    for (let i = 0; i < n; i++) {
      const e = this.enemies[(this.#turn + i) % n];
      if (!e.health && e.mode !== "dead") {
        this.eliminated++;
        this.pickups.push({ id: e.id, x: e.x, z: e.z });
      }
      const allowSearch = !granted && e.health > 0;
      if (allowSearch) {
        granted = true;
        nextTurn = (this.#turn + i + 1) % n;
      }
      damage += e.step(
        dt,
        player,
        radius,
        allowSearch,
        this.enemies,
        projectiles,
      );
    }
    this.#turn = nextTurn;
    return damage;
  }
  finish(player: Point, health: number) {
    if (this.state === "victory" || this.state === "defeat") return;
    if (!health) {
      this.state = "defeat";
      this.warning = undefined;
      this.pending = 0;
      this.#spawnTicks = 0;
      for (const e of this.enemies) {
        if (e.health > 0) {
          e.mode = "chase";
          e.timer = 0;
        }
      }
      return;
    }
    this.pickups = this.pickups.filter((p) => {
      if (
        Math.hypot(player.x - p.x, player.z - p.z) >
        this.config.economy.pickupRadius
      )
        return true;
      this.currency += this.config.economy.reward;
      return false;
    });
    if (
      this.state === "active" &&
      !this.pending &&
      this.enemies.every((e) => !e.health)
    ) {
      this.completedWaves = this.wave;
      this.state =
        !this.config.endless && this.wave === this.config.waves.length
          ? "victory"
          : "intermission";
    }
  }
  nextWave() {
    if (this.state !== "intermission") return;
    if (this.config.endless && this.wave === maxEndlessWave) return;
    this.shopMessage = "";
    this.wave++;
    this.#definition =
      this.config.endless?.(this.wave) ?? this.config.waves[this.wave - 1];
    if (this.config.endless) this.pickups.length = 0;
    this.pending = this.#definition.schedule.length;
    this.enemies.length = 0;
    this.#spawnTicks = this.#definition.firstSpawnTicks;
    this.state = "active";
  }
}
