import { Pursuer } from "../enemy/pursuer";
import { Combat } from "../combat/combat";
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
  }
>;
export class PlayerWorldSimulation {
  #player = initial();
  #enemy = new Pursuer();
  #combat = new Combat(this.#enemy);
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
      enemy: this.#enemy.snapshot,
    };
  }
  get seconds() {
    return this.ticks * this.stepSeconds;
  }
  reset() {
    this.#player = initial();
    this.#enemy = new Pursuer();
    this.#combat = new Combat(this.#enemy);
    this.#delay = 0;
    this.#exhausted = false;
    this.ticks = 0;
  }
  step(cmd?: Command) {
    if (this.#player.health <= 0) return;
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
      this.#enemy.health > 0 &&
      Math.hypot(pos.x - this.#enemy.x, pos.z - this.#enemy.z) <
        config.radius + this.#enemy.radius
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
    this.#combat.step(dt, p, cmd?.fire, cmd?.reload);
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
    p.health = Math.max(0, p.health - this.#enemy.step(dt, p, config.radius));
    if (p.health === 0) {
      p.moving = false;
      p.sprinting = false;
      this.#combat.cancelTransientEffects();
    }
  }
}
