import { Pursuer, grid, tuning } from "../enemy/pursuer";
import { type Point } from "../world/salvageYard";

const counts = [2, 4, 6] as const;
const spawnPoints = [
  { x: 7.25, z: 1.25 },
  { x: -12.25, z: 6.25 },
  { x: 12.25, z: -8.25 },
  { x: -9.25, z: -13.25 },
  { x: 2.25, z: 13.25 },
  { x: -14.25, z: -1.25 },
].filter((point) => grid.walkable(grid.index(point)));

export class SurvivalEncounter {
  enemies: Pursuer[] = [new Pursuer()];
  pickups: { id: string; x: number; z: number }[] = [];
  state: "active" | "intermission" | "victory" | "defeat" = "active";
  wave = 1;
  pending = 1;
  currency = 0;
  damageLevel = 0;
  shopMessage = "";
  eliminated = 0;
  #serial = 1;
  #spawnTicks = 240;
  #turn = 0;

  advance(player: Point, radius: number, dt: number) {
    let damage = 0;
    if (this.state !== "active") return damage;
    if (this.pending && --this.#spawnTicks <= 0) {
      const point = Array.from(
        { length: spawnPoints.length },
        (_, offset) =>
          spawnPoints[(this.#serial + offset) % spawnPoints.length],
      ).find(
        (p) =>
          Math.hypot(p.x - player.x, p.z - player.z) >= 5 &&
          this.enemies.every(
            (e) =>
              !e.health ||
              Math.hypot(e.x - p.x, e.z - p.z) >= 2 * tuning.radius,
          ),
      );
      if (point) {
        this.enemies.push(new Pursuer("pursuer-" + ++this.#serial, point));
        this.pending--;
      }
      this.#spawnTicks = point ? 120 : 15;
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
      damage += e.step(dt, player, radius, allowSearch, this.enemies);
    }
    this.#turn = nextTurn;
    return damage;
  }
  finish(player: Point, health: number) {
    if (this.state === "victory" || this.state === "defeat") return;
    if (!health) {
      this.state = "defeat";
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
      if (Math.hypot(player.x - p.x, player.z - p.z) > 1.25) return true;
      this.currency += 5;
      return false;
    });
    if (
      this.state === "active" &&
      !this.pending &&
      this.enemies.every((e) => !e.health)
    )
      this.state = this.wave === counts.length ? "victory" : "intermission";
  }
  nextWave() {
    if (this.state !== "intermission") return;
    this.shopMessage = "";
    this.wave++;
    this.pending = counts[this.wave - 1];
    this.enemies.length = 0;
    this.#spawnTicks = 1;
    this.state = "active";
  }
}
