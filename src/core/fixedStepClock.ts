export const SIMULATION_HZ = 60;

export class FixedStepClock {
  readonly stepSeconds: number;
  readonly maxFrameSeconds: number;
  readonly maxUpdates: number;
  #previous: number | undefined;
  #remainder = 0;
  #elapsed = 0;

  constructor(
    stepSeconds = 1 / SIMULATION_HZ,
    maxFrameSeconds = 0.25,
    maxUpdates = 5,
  ) {
    if (
      !Number.isFinite(stepSeconds) ||
      stepSeconds <= 0 ||
      !Number.isFinite(maxFrameSeconds) ||
      maxFrameSeconds <= 0 ||
      !Number.isSafeInteger(maxUpdates) ||
      maxUpdates <= 0 ||
      !Number.isSafeInteger(Math.ceil(maxFrameSeconds / stepSeconds) + 1)
    ) {
      throw new RangeError("Invalid fixed-step timing configuration");
    }
    this.stepSeconds = stepSeconds;
    this.maxFrameSeconds = maxFrameSeconds;
    this.maxUpdates = maxUpdates;
  }

  get elapsedSeconds() {
    return this.#elapsed;
  }
  get remainderSeconds() {
    return this.#remainder;
  }

  reset() {
    this.#previous = undefined;
    this.#remainder = 0;
    this.#elapsed = 0;
  }

  // requestAnimationFrame timestamps are milliseconds. The accumulator uses seconds.
  advance(timestamp: number) {
    this.#elapsed = 0;
    if (
      !Number.isFinite(timestamp) ||
      timestamp < 0 ||
      (this.#previous !== undefined && timestamp <= this.#previous)
    )
      return 0;

    const previous = this.#previous;
    this.#previous = timestamp;
    if (previous === undefined) return 0;

    this.#elapsed = (timestamp - previous) / 1000;
    const total =
      this.#remainder + Math.min(this.#elapsed, this.maxFrameSeconds);
    // Work in step units so the tolerance scales with the configured timestep.
    const steps = total / this.stepSeconds;
    const whole = Math.floor(steps + 1e-9);
    this.#remainder = Math.max(0, steps - whole) * this.stepSeconds;
    return Math.min(whole, this.maxUpdates);
  }
}
