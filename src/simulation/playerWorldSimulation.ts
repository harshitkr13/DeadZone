import { maxRunTicks } from "../content/endless";
import { Projectiles } from "../combat/projectiles";
import {
  mvpRun,
  playerRadius,
  type RunConfiguration,
} from "../content/runConfiguration";
import { SurvivalEncounter } from "./survivalEncounter";
import { Pursuer } from "../enemy/pursuer";
import { Combat } from "../combat/combat";
import { move, type Point } from "../world/salvageYard";
export const config = Object.freeze({
  health: 100,
  stamina: 100,
  walk: 4,
  sprint: 6.5,
  drain: 20,
  regen: 15,
  delay: 1,
  radius: playerRadius,
});
if (Object.values(config).some((v) => !Number.isFinite(v) || v <= 0))
  throw Error("Invalid player tuning");

export interface Command {
  right: number;
  forward: number;
  sprint: boolean;
  aim?: Point;
  fire?: Point;
  automaticAim?: Point;
  reload?: boolean;
  shop?: "heal" | "ammo" | "damage" | "next";
}
function initial(spawn: Point) {
  return {
    x: spawn.x as number,
    z: spawn.z as number,
    facing: 0,
    health: config.health as number,
    stamina: config.stamina as number,
    moving: false,
    sprinting: false,
  };
}
export type Player = Readonly<
  ReturnType<typeof initial> & {
    seconds: number;
    impacts: ReadonlyArray<Readonly<Projectiles["impacts"][number]>>;
    purchased: boolean;
    collected: number;
    combat: Combat["state"];
    projectiles: Projectiles["snapshots"];
    enemy: Pursuer["snapshot"];
    enemies: Pursuer["snapshot"][];
    run: {
      state: SurvivalEncounter["state"];
      wave: number;
      completedWaves: number;
      warning?: Point;
      warningTicksRemaining: number;
      pending: number;
      currency: number;
      shopMessage: string;
      damageLevel: number;
      eliminated: number;
      pickups: SurvivalEncounter["pickups"];
    };
  }
>;
export interface RunOutcome {
  readonly outcome: "victory" | "defeat" | "wave-clear";
  readonly completedWaves: number;
  readonly eliminations: number;
  readonly ticks: number;
}

const pendingOutcomes = new WeakMap<RunOutcome, RunConfiguration>();

export function claimRunOutcome(
  outcome: RunOutcome,
  configuration: RunConfiguration,
) {
  return (
    pendingOutcomes.get(outcome) === configuration &&
    pendingOutcomes.delete(outcome)
  );
}

export class PlayerWorldSimulation {
  #outcome?: RunOutcome;
  takeOutcome(): RunOutcome | undefined {
    const { state, completedWaves, eliminated } = this.#run;
    const outcome =
      state === "victory" || state === "defeat"
        ? state
        : this.configuration.endless && state === "intermission"
          ? "wave-clear"
          : undefined;
    if (
      !outcome ||
      (this.#outcome?.outcome === outcome &&
        this.#outcome.completedWaves === completedWaves)
    )
      return;
    if (this.#outcome) pendingOutcomes.delete(this.#outcome);
    this.#outcome = Object.freeze({
      outcome,
      completedWaves,
      eliminations: eliminated,
      ticks: this.ticks,
    });
    pendingOutcomes.set(this.#outcome, this.configuration);
    return this.#outcome;
  }
  #player: ReturnType<typeof initial>;
  #run: SurvivalEncounter;
  readonly #initialEnemy: Pursuer["snapshot"];
  #combat: Combat;
  #projectiles: Projectiles;
  #delay = 0;
  #exhausted = false;
  #purchased = false;
  #collected = 0;
  ticks = 0;
  constructor(
    readonly stepSeconds: number,
    readonly configuration: RunConfiguration = mvpRun,
  ) {
    if (!Number.isFinite(stepSeconds) || stepSeconds <= 0)
      throw RangeError("Invalid timestep");
    this.#player = initial(configuration.map.spawn);
    this.#run = new SurvivalEncounter(configuration);
    this.#initialEnemy =
      this.#run.enemies[0]?.snapshot ??
      new Pursuer(
        "pending",
        configuration.map.enemySpawns[0],
        configuration.waves[0].schedule[0],
        configuration.map,
      ).snapshot;
    this.#projectiles = new Projectiles(this.configuration.map);
    this.#combat = new Combat(
      this.#run.enemies,
      configuration.weapon,
      configuration.map,
      this.#projectiles,
    );
  }
  get encounterState() {
    return this.#run.state;
  }

  get player(): Player {
    return {
      ...this.#player,
      seconds: this.seconds,
      impacts: this.#projectiles.impacts.slice(),
      purchased: this.#purchased,
      collected: this.#collected,
      combat: this.#combat.state,
      projectiles: this.#projectiles.snapshots,
      enemy: this.#run.enemies[0]?.snapshot ?? { ...this.#initialEnemy },
      enemies: this.#run.enemies.map((e) => e.snapshot),
      run: {
        state: this.#run.state,
        wave: this.#run.wave,
        completedWaves: this.#run.completedWaves,
        warning: this.#run.warning && { ...this.#run.warning },
        warningTicksRemaining: this.#run.warningTicksRemaining,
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
    if (this.#outcome) pendingOutcomes.delete(this.#outcome);
    this.#outcome = undefined;
    this.#player = initial(this.configuration.map.spawn);
    this.#run = new SurvivalEncounter(this.configuration);

    this.#projectiles = new Projectiles(this.configuration.map);
    this.#combat = new Combat(
      this.#run.enemies,
      this.configuration.weapon,
      this.configuration.map,
      this.#projectiles,
    );
    this.#delay = 0;
    this.#exhausted = false;
    this.#purchased = false;
    this.#collected = 0;
    this.ticks = 0;
  }
  step(cmd?: Command) {
    if (this.#player.health <= 0 || this.#run.state === "victory") return;
    this.#purchased = false;
    this.#collected = 0;
    this.#projectiles.impacts.length = 0;
    this.ticks++;
    if (this.configuration.endless && this.ticks === maxRunTicks) {
      this.#player.health = 0;
      this.#player.moving = this.#player.sprinting = false;
      this.#run.finish(this.#player, 0);
      this.#combat.cancelTransientEffects();
      this.#projectiles.clear();
      return;
    }
    const { map, economy, weapon } = this.configuration;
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
      map.half,
      map.solids,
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
    const fire =
      weapon.firing === "auto-hitscan"
        ? (cmd?.automaticAim ?? cmd?.fire)
        : cmd?.fire;
    const aim = fire ?? cmd?.aim;
    const run = this.#run;
    if (run.state === "intermission" && cmd?.shop) {
      run.shopMessage = "Purchase unavailable: check supplies and capacity.";
      if (cmd.shop === "next") {
        const wave = run.wave;
        run.nextWave();
        if (this.configuration.endless && run.wave !== wave) {
          if (this.#outcome) pendingOutcomes.delete(this.#outcome);
          this.#outcome = undefined;
          this.#combat.clearShotFeedback();
        }
      } else if (
        cmd.shop === "damage" &&
        run.damageLevel < economy.damageLevels &&
        run.currency >= economy.damagePrice
      ) {
        this.#purchased = true;
        run.currency -= economy.damagePrice;
        run.damageLevel++;
        run.shopMessage = "Damage upgraded";
      } else if (
        cmd.shop === "heal" &&
        p.health < config.health &&
        run.currency >= economy.healPrice
      ) {
        this.#purchased = true;
        run.currency -= economy.healPrice;
        run.shopMessage = "Health restored";
        p.health = Math.min(config.health, p.health + economy.healAmount);
      } else if (
        cmd.shop === "ammo" &&
        run.currency >= economy.ammoPrice &&
        this.#combat.supply(weapon.resupply?.purchase ?? economy.ammoRounds)
      ) {
        this.#purchased = true;
        run.currency -= economy.ammoPrice;
        run.shopMessage = "Reserve refilled";
      }
    }
    if (
      this.#combat.state.magazine === 0 &&
      this.#combat.state.reserve === 0 &&
      cmd?.reload
    )
      this.#combat.supply(
        weapon.resupply?.emergency ?? economy.emergencyRounds,
      );
    this.#combat.step(
      dt,
      p,
      run.state === "active" ? fire : undefined,
      cmd?.reload,
      weapon.damage +
        (weapon.resupply?.damageIncrease ?? economy.damageIncrease) *
          run.damageLevel,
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
    if (run.state === "active") {
      const target = {
        x: p.x,
        z: p.z,
        id: "player",
        radius: config.radius,
        health: p.health,
      };
      this.#projectiles.step(dt, run.enemies, target);
      p.health = target.health;
    }
    p.health = Math.max(
      0,
      p.health - this.#run.advance(p, config.radius, dt, this.#projectiles),
    );
    const before = run.currency;
    this.#run.finish(p, p.health);
    this.#collected = run.currency - before;
    if (run.state !== "active") this.#projectiles.clear();
    if (run.state === "victory" || p.health === 0) {
      p.moving = false;
      p.sprinting = false;
      this.#combat.cancelTransientEffects();
    }
  }
}
