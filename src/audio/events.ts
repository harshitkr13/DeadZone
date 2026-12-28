import type { Player } from "../simulation/playerWorldSimulation";
import type { Cue } from "./synthesis";
import type { Theme } from "./score";
export type Play = (
  cue: Cue,
  priority: number,
  level?: number,
  pitch?: number,
) => void;
const weapons: Record<string, [Cue, number]> = {
  "starter-pistol": ["pistol", 2],
  "rapid-carbine": ["carbine", 5],
  scattergun: ["scatter", -5],
  "pulse-launcher": ["pulse", 9],
};
const enemies: Record<string, [Cue, Cue, number, number]> = {
  pursuer: ["pursue", "servo", 1.24, 0],
  rusher: ["rush", "servo", 0.98, 7],
  brute: ["brute", "tread", 1.52, -3],
  charger: ["engine", "tread", 1.42, 3],
  spitter: ["pressure", "servo", 1.65, -5],
  warden: ["press", "tread", 1.85, -7],
  overlord: ["aimed", "servo", 2, 3],
};
export class RunSounds {
  private previous?: Player;
  private steps = 0;
  private shot = 0;
  private walking = new Map<string, number>();
  private nextDry = 0;
  private bolt = 0;
  private readonly weapon;
  constructor(
    id: string,
    private play: Play,
  ) {
    this.weapon = weapons[id] ?? weapons["starter-pistol"];
  }
  reset() {
    this.previous = undefined;
    this.steps = this.shot = this.nextDry = this.bolt = 0;
    this.walking.clear();
  }
  consume(p: Player): Theme {
    const last = this.previous;
    const actors = p.enemies;
    let live = 0,
      boss = false;
    for (const e of actors)
      if (e.health) {
        live++;
        if (e.archetype === "warden" || e.archetype === "overlord") boss = true;
      }
    const theme =
      p.run.state === "defeat"
        ? "defeat"
        : p.run.state === "victory"
          ? "victory"
          : boss
            ? "boss"
            : live >= 4 || p.health <= 30
              ? "tension"
              : "field";
    if (last && p.seconds === last.seconds) return theme;
    this.previous = p;
    const play = this.play;
    if (!last || p.run.wave !== last.run.wave) play("wave", 2);
    if (last && p.run.completedWaves > last.run.completedWaves)
      play("clear", 3);
    if (p.purchased) play("buy", 3);
    if (p.collected > 0) play("pickup", 2);
    if (last && last.health > p.health) play(p.health ? "hurt" : "defeat", 5);
    if (last && p.moving) {
      this.steps += Math.hypot(p.x - last.x, p.z - last.z);
      const length = p.sprinting ? 1.62 : 1.38;
      if (this.steps >= length) {
        this.steps %= length;
        play(p.sprinting ? "sprint" : "step", 1);
      }
    }
    const [sound, pitch] = this.weapon,
      c = p.combat;
    if (c.reload && !last?.combat.reload) play("latch", 3, 1, pitch);
    if (c.loaded) play("loaded", 3, 1, pitch);
    if (c.empty && p.seconds >= this.nextDry) {
      play("empty", 2);
      this.nextDry = p.seconds + 0.33;
    }
    // A terminal step can clear feedback while retaining the accepted last shot.
    const shots = c.feedback.length ? c.feedback : c.shot ? [c.shot] : [];
    for (const shot of shots)
      if (shot.id > this.shot) {
        this.shot = shot.id;
        play(sound, 3);
        for (const hit of shot.impacts)
          if (hit.kind !== "miss") play(hit.kind, 2, 0.68);
      }
    for (const impact of p.impacts)
      play(impact.owner === "player" ? "energyHit" : impact.kind, 2);
    for (const key of this.walking.keys())
      if (!actors.some((e) => e.id === key && e.health))
        this.walking.delete(key);
    for (const e of actors) {
      const old = last?.enemies.find((a) => a.id === e.id);
      const [wind, foot, stride, tune] =
        enemies[e.archetype] ?? enemies.pursuer;
      const gain = 1 / (1 + 0.12 * Math.hypot(e.x - p.x, e.z - p.z));
      const heavy = e.archetype === "warden" || e.archetype === "overlord";
      if (!e.health) {
        if (old?.health)
          play(
            heavy ? "shutdown" : "down",
            heavy ? 5 : 2,
            heavy ? 1 : gain,
            tune,
          );
        continue;
      }
      if (old && e.mode === "chase") {
        const travel =
          (this.walking.get(e.id) ?? 0) + Math.hypot(e.x - old.x, e.z - old.z);
        if (travel >= stride) play(foot, 0, gain * 0.66, tune);
        this.walking.set(e.id, travel % stride);
      }
      if (old?.mode === e.mode) continue;
      if (e.mode === "windup") {
        const a = e.attack;
        play(
          a === "charge" || a === "shockwave" || a === "radial" || a === "aimed"
            ? a === "shockwave"
              ? "shock"
              : a
            : wind,
          4,
          Math.max(0.55, gain),
        );
      }
      if (e.mode === "dash") play("dash", 4, 1, tune);
      if (
        e.mode === "recovery" &&
        old?.mode === "windup" &&
        e.archetype !== "spitter" &&
        e.archetype !== "overlord"
      )
        play(
          e.attack === "shockwave" ? "slam" : heavy ? "press" : "strike",
          3,
          Math.max(0.55, gain),
          tune,
        );
    }
    // A spread is a single emitter discharge, even when it launches eight bolts.
    let previousSource = "";
    for (const b of p.projectiles) {
      if (b.id <= this.bolt) continue;
      this.bolt = b.id;
      if (b.owner !== "enemy" || b.source === previousSource) continue;
      previousSource = b.source;
      const source = actors.find((e) => e.id === b.source);
      play("bolt", 3, 0.9, source?.archetype === "overlord" ? 4 : -6);
    }
    return theme;
  }
}
