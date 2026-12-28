import { Mixer } from "./mixer";
import { RunSounds, type Play } from "./events";
import { readAudio, type Levels } from "./preferences";
import type { Site } from "./synthesis";
import type { Theme } from "./score";
import type { Player } from "../simulation/playerWorldSimulation";

export class GameAudio {
  private context?: AudioContext;
  private mixer?: Mixer;
  private events = new AbortController();
  private retired = false;
  private background = false;
  private pending = false;
  private paused = false;
  private theme: Theme = "menu";
  private site?: Site;
  private consumer?: RunSounds;
  levels = readAudio(() => window.localStorage);
  constructor(private create = () => new AudioContext()) {
    const options = { signal: this.events.signal, capture: true };
    const unlock = (e: Event) => {
      if (e.isTrusted) this.activate();
    };
    for (const key of ["pointerdown", "keydown", "click"])
      window.addEventListener(key, unlock, options);
    const focus = () => {
      this.background = document.hidden || !document.hasFocus();
      this.sync();
    };
    window.addEventListener(
      "blur",
      () => {
        this.background = true;
        this.sync();
      },
      { signal: this.events.signal },
    );
    window.addEventListener("focus", focus, { signal: this.events.signal });
    document.addEventListener("visibilitychange", focus, options);
  }
  activate() {
    if (this.retired || this.pending || this.context?.state === "running")
      return;
    try {
      const ctx = (this.context ??= this.create());
      if (!this.mixer) {
        this.mixer = new Mixer(ctx);
        ctx.onstatechange = () => this.sync();
      }
      if (ctx.state === "running") {
        this.sync();
        return;
      }
      this.pending = true;
      void ctx
        .resume()
        .then(
          () => this.sync(),
          () => {},
        )
        .finally(() => {
          this.pending = false;
        });
    } catch {
      this.pending = false;
      this.close();
    }
  }
  private close() {
    const ctx = this.context;
    this.context = undefined;
    if (ctx) ctx.onstatechange = null;
    try {
      this.mixer?.dispose();
    } catch {
      /* Unavailable output. */
    }
    this.mixer = undefined;
    try {
      if (ctx) void ctx.close().catch(() => {});
    } catch {
      /* Already unavailable. */
    }
  }
  private get ready() {
    return (
      !this.retired &&
      !this.background &&
      !this.levels.mute &&
      this.context?.state === "running"
    );
  }
  private sync() {
    try {
      if (!this.mixer) return;
      this.mixer.levels(this.levels);
      if (!this.ready || this.paused) this.mixer.stop();
      else this.mixer.set(this.theme, this.site);
    } catch {
      this.close();
    }
  }
  configure(levels: Levels) {
    this.levels = { ...levels };
    this.sync();
  }
  play: Play = (cue, priority, level, pitch) => {
    if (!this.ready || (this.paused && cue !== "click")) return;
    try {
      this.mixer?.play(cue, priority, level, pitch);
    } catch {
      this.close();
    }
  };
  menu(theme: Theme = "menu") {
    // Submenus share the title score and its still-playing navigation cues.
    if (!this.consumer && this.theme === theme && !this.paused) return;
    this.consumer = undefined;
    this.site = undefined;
    this.theme = theme;
    this.paused = false;
    try {
      this.mixer?.stop();
    } catch {
      this.close();
    }
    this.sync();
  }
  run(id: string, map: string) {
    try {
      this.mixer?.stop();
    } catch {
      this.close();
    }
    this.consumer = new RunSounds(id, this.play);
    this.site =
      map === "pumping-station"
        ? "station"
        : map === "freight-depot"
          ? "depot"
          : "yard";
    this.paused = false;
    this.theme = "field";
    this.sync();
  }
  pause(value: boolean) {
    if (this.paused === value) return;
    this.paused = value;
    this.sync();
  }
  observe(p: Player) {
    if (!this.consumer || this.paused) return;
    const theme = this.consumer.consume(p);
    if (theme !== this.theme) {
      this.theme = theme;
      if (theme === "victory" || theme === "defeat") this.site = undefined;
      this.sync();
    }
  }
  dispose() {
    this.retired = true;
    this.events.abort();
    this.consumer = undefined;
    this.close();
  }
}
