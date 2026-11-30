import { SurvivalEncounter } from "./survivalEncounter";
import { Pursuer } from "../enemy/pursuer";
import { Combat, weapon } from "../combat/combat";
import { move, yard, validateWorld, type Point } from "../world/salvageYard";
export const config = Object.freeze({
  health: 100,
  stamina: 100,
  walk: 4,
  sprint: 6.5,
  drain: 20,
  regen: 15,
  delay: 1,
  radius: 0.4,
});
if (Object.values(config).some((v) => !Number.isFinite(v) || v <= 0))
  throw Error("Invalid player tuning");
validateWorld(yard, config.radius);
export interface Command {
  right: number;
  forward: number;
  sprint: boolean;
  aim?: Point;
  fire?: Point;
  reload?: boolean;
  shop?: "heal" | "ammo" | "damage" | "next";
}
function initial() {
  return {
    x: yard.spawn.x as number,
    z: yard.spawn.z as number,
    facing: 0,
    health: config.health as number,
    stamina: config.stamina as number,
    moving: false,
    sprinting: false,
  };
}
export type Player = Readonly<
  ReturnType<typeof initial> & {
    combat: Combat["state"];
    enemy: Pursuer["snapshot"];
    enemies: Pursuer["snapshot"][];
    run: {
      state: SurvivalEncounter["state"];
      wave: number;
      pending: number;
      currency: number;
      shopMessage: string;
      damageLevel: number;
      eliminated: number;
      pickups: SurvivalEncounter["pickups"];
    };
  }
>;
export class PlayerWorldSimulation {
  #player = initial();
  #run = new SurvivalEncounter();
  #initialEnemy = this.#run.enemies[0];
  #combat = new Combat(this.#run.enemies);
  #delay = 0;
  #exhausted = false;
  ticks = 0;
  constructor(readonly stepSeconds: number) {
    if (!Number.isFinite(stepSeconds) || stepSeconds <= 0)
      throw RangeError("Invalid timestep");
  }
  get player(): Player {
    return {
      ...this.#player,
      combat: this.#combat.state,
      enemy: (this.#run.enemies[0] ?? this.#initialEnemy).snapshot,
      enemies: this.#run.enemies.map((e) => e.snapshot),
      run: {
        state: this.#run.state,
        wave: this.#run.wave,
        pending: this.#run.pending,
        currency: this.#run.currency,
        shopMessage: this.#run.shopMessage,
        damageLevel: this.#run.damageLevel,
        eliminated: this.#run.eliminated,
        pickups: this.#run.pickups.map((p) => ({ ...p })),
      },
    };
  }
  get seconds() {
    return this.ticks * this.stepSeconds;
  }
  reset() {
    this.#player = initial();
    this.#run = new SurvivalEncounter();
    this.#initialEnemy = this.#run.enemies[0];
    this.#combat = new Combat(this.#run.enemies);
    this.#delay = 0;
    this.#exhausted = false;
    this.ticks = 0;
  }
  step(cmd?: Command) {
    if (this.#player.health <= 0 || this.#run.state === "victory") return;
    this.ticks++;
    const p = this.#player,
      dt = this.stepSeconds;
    const right = Number.isFinite(cmd?.right) ? Math.sign(cmd!.right) : 0;
    const forward = Number.isFinite(cmd?.forward) ? Math.sign(cmd!.forward) : 0;
    const scale = Math.SQRT1_2 / (Math.hypot(right, forward) || 1);
    if (!cmd?.sprint && p.stamina >= config.drain * dt) this.#exhausted = false;
    const sprint =
      !!cmd?.sprint &&
      !this.#exhausted &&
      p.stamina + 1e-9 >= config.drain * dt;
    const distance = (sprint ? config.sprint : config.walk) * dt;
    const pos = move(
      p,
      (right - forward) * scale * distance,
      (-right - forward) * scale * distance,
      config.radius,
      yard.half,
      yard.solids,
    );
    if (
      this.#run.enemies.some(
        (e) =>
          e.health > 0 &&
          Math.hypot(pos.x - e.x, pos.z - e.z) < config.radius + e.radius,
      )
    ) {
      pos.x = p.x;
      pos.z = p.z;
    }
    p.moving = Math.hypot(pos.x - p.x, pos.z - p.z) > 1e-9;
    Object.assign(p, pos);
    p.sprinting = sprint && p.moving;
    if (p.sprinting) {
      p.stamina = Math.max(0, p.stamina - config.drain * dt);
      this.#delay = config.delay;
      if (p.stamina < config.drain * dt - 1e-9) {
        p.stamina = 0;
        this.#exhausted = true;
      }
    } else if (this.#delay > 1e-9) this.#delay = Math.max(0, this.#delay - dt);
    else p.stamina = Math.min(config.stamina, p.stamina + config.regen * dt);
    const aim = cmd?.fire ?? cmd?.aim;
    const run = this.#run;
    if (run.state === "intermission" && cmd?.shop) {
      run.shopMessage = "Purchase unavailable: check supplies and capacity.";
      if (cmd.shop === "next") run.nextWave();
      else if (
        cmd.shop === "damage" &&
        run.damageLevel < 2 &&
        run.currency >= 5
      ) {
        run.currency -= 5;
        run.damageLevel++;
        run.shopMessage = "Damage upgraded";
      } else if (
        cmd.shop === "heal" &&
        p.health < config.health &&
        run.currency >= 3
      ) {
        run.currency -= 3;
        run.shopMessage = "Health restored";
        p.health = Math.min(config.health, p.health + 40);
      } else if (
        cmd.shop === "ammo" &&
        run.currency >= 2 &&
        this.#combat.supply(24)
      ) {
        run.currency -= 2;
        run.shopMessage = "Reserve refilled";
      }
    }
    if (
      this.#combat.state.magazine === 0 &&
      this.#combat.state.reserve === 0 &&
      cmd?.reload
    )
      this.#combat.supply(6);
    this.#combat.step(
      dt,
      p,
      run.state === "active" ? cmd?.fire : undefined,
      cmd?.reload,
      weapon.damage + 10 * run.damageLevel,
    );
    if (aim) {
      const dx = aim.x - p.x,
        dz = aim.z - p.z;
      if (
        Number.isFinite(dx) &&
        Number.isFinite(dz) &&
        Math.hypot(dx, dz) > 1e-7
      )
        p.facing = Math.atan2(dx, dz);
    }
    p.health = Math.max(0, p.health - this.#run.advance(p, config.radius, dt));
    this.#run.finish(p, p.health);
    if (run.state === "victory" || p.health === 0) {
      p.moving = false;
      p.sprinting = false;
      this.#combat.cancelTransientEffects();
    }
  }
}
