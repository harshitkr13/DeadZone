import { mvpRun, type RunConfiguration } from "../content/runConfiguration";
import { FixedStepClock } from "./fixedStepClock";
import {
  type Command,
  type Player,
  type RunOutcome,
  PlayerWorldSimulation,
} from "../simulation/playerWorldSimulation";

export type GameState =
  "initializing" | "running" | "paused" | "error" | "disposed";

export interface FrameScheduler {
  request(frame: (timestamp: number) => void): number;
  cancel(id: number): void;
}

interface RuntimePorts {
  scheduler: FrameScheduler;
  draw(player: Player, elapsed: number, reset: boolean): void;
  command?(state: Player["run"]["state"]): Command;
  outcome?(result: RunOutcome): void;
  publish(game: GameRuntime): void;
  clearInput(): void;
  observeStep?(player: Player): void;
  endInputStep(): void;
  release(): void;
  reportError(error: unknown): void;
}

export class GameRuntime {
  #clock = new FixedStepClock();
  #simulation: PlayerWorldSimulation;
  #state: GameState = "initializing";
  #frame: number | undefined;
  #generation = 0;
  #started = false;
  #frameCallback: ((timestamp: number) => void) | undefined;
  #hidden = false;
  #contextAvailable = true;
  #sampleFrames = 0;
  #sampleSeconds = 0;
  #fps: number | null = null;
  #frameMs: number | null = null;
  #released = false;

  constructor(
    private readonly ports: RuntimePorts,
    configuration: RunConfiguration = mvpRun,
  ) {
    this.#simulation = new PlayerWorldSimulation(
      this.#clock.stepSeconds,
      configuration,
    );
  }

  get state() {
    return this.#state;
  }
  get ticks() {
    return this.#simulation.ticks;
  }
  get seconds() {
    return this.#simulation.seconds;
  }
  get player() {
    return this.#simulation.player;
  }
  get fps() {
    return this.#fps;
  }
  get frameMs() {
    return this.#frameMs;
  }
  get canResume() {
    return (
      !this.#hidden &&
      this.#contextAvailable &&
      this.#state !== "error" &&
      this.#state !== "disposed"
    );
  }

  start(initialize: () => void) {
    if (this.#state !== "initializing" || this.#started) return;
    this.#started = true;
    try {
      initialize();
      if (this.#state !== "initializing") return;
      this.#state = "paused";
      if (this.canResume) this.resume();
      else this.#publish();
    } catch (error) {
      this.fail(error);
    }
  }

  pause() {
    if (this.#state === "paused") {
      this.ports.clearInput();
      return;
    }
    if (this.#state !== "running") return;
    this.#state = "paused";
    this.#stopTiming();
    this.ports.clearInput();
    this.#publish();
  }

  resume() {
    if (this.#state !== "paused" || !this.canResume) return;
    this.#state = "running";
    this.ports.clearInput();
    this.#publish();
    this.#schedule();
  }

  togglePause() {
    if (this.#state === "running") this.pause();
    else this.resume();
  }

  restart() {
    if (this.#state !== "running" && this.#state !== "paused") return;
    this.#stopTiming();
    this.ports.clearInput();
    this.#simulation.reset();
    this.#state = this.canResume ? "running" : "paused";
    this.#publish();
    this.redraw();
    if (this.#state === "running") this.#schedule();
  }

  setHidden(hidden: boolean) {
    this.#hidden = hidden;
    if (hidden && this.#state === "running") this.pause();
    else if (this.#state === "paused") {
      if (hidden) this.ports.clearInput();
      this.#publish();
    }
  }

  setContextAvailable(available: boolean) {
    this.#contextAvailable = available;
    if (!available && this.#state === "running") this.pause();
    else if (this.#state === "paused") {
      if (!available) this.ports.clearInput();
      this.#publish();
    }
    if (available && this.#state === "paused") this.redraw();
  }

  redraw() {
    if (
      (this.#state !== "running" && this.#state !== "paused") ||
      !this.#contextAvailable
    )
      return;
    try {
      this.ports.draw(this.player, 0, this.ticks === 0);
    } catch (error) {
      this.fail(error);
    }
  }

  fail(error: unknown) {
    if (this.#state === "error" || this.#state === "disposed") return;
    this.#state = "error";
    this.#stopTiming();
    this.#release();
    this.ports.reportError(error);
    this.#publish();
  }

  dispose() {
    if (this.#state === "disposed") return;
    this.#state = "disposed";
    this.#stopTiming();
    this.#release();
  }

  #release() {
    if (this.#released) return;
    this.#released = true;
    try {
      this.ports.release();
    } catch (error) {
      console.error("DeadZone cleanup failed", error);
    }
  }

  #stopTiming() {
    this.#generation++;
    this.#frameCallback = undefined;
    if (this.#frame !== undefined) this.ports.scheduler.cancel(this.#frame);
    this.#frame = undefined;
    this.#clock.reset();
    this.#sampleFrames = 0;
    this.#sampleSeconds = 0;
    this.#fps = null;
    this.#frameMs = null;
  }

  #schedule() {
    if (this.#state !== "running" || this.#frame !== undefined) return;
    const generation = this.#generation;
    try {
      this.#frameCallback ??= (timestamp) =>
        this.#onFrame(timestamp, generation);
      this.#frame = this.ports.scheduler.request(this.#frameCallback);
    } catch (error) {
      this.fail(error);
    }
  }

  #onFrame(timestamp: number, generation: number) {
    if (generation !== this.#generation || this.#state !== "running") return;
    this.#frame = undefined;
    try {
      const updates = this.#clock.advance(timestamp);
      for (let i = 0; i < updates; i++) {
        this.#simulation.step(
          this.ports.command?.(this.#simulation.encounterState),
        );
        this.ports.endInputStep();
        this.ports.observeStep?.(this.player);
        if (generation !== this.#generation) return;
        if (this.ports.outcome) {
          const outcome = this.#simulation.takeOutcome();
          if (outcome) this.ports.outcome(outcome);
        }
        if (generation !== this.#generation) return;
      }
      this.ports.draw(
        this.player,
        Math.min(this.#clock.elapsedSeconds, 0.25),
        this.ticks === 0,
      );
      if (generation !== this.#generation) return;
      const elapsed = this.#clock.elapsedSeconds;
      if (elapsed > 0) {
        this.#sampleFrames++;
        this.#sampleSeconds += elapsed;
        if (this.#sampleSeconds + 1e-9 >= 0.5) {
          this.#fps = this.#sampleFrames / this.#sampleSeconds;
          this.#frameMs = 1000 / this.#fps;
          this.#sampleFrames = 0;
          this.#sampleSeconds = 0;
          this.#publish();
        }
      }
      this.#schedule();
    } catch (error) {
      this.fail(error);
    }
  }

  #publish() {
    this.ports.publish(this);
  }
}
