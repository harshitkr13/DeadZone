import { expect, it } from "vitest";
import { FixedStepClock } from "../../src/core/fixedStepClock";
import { PlayerWorldSimulation } from "../../src/simulation/playerWorldSimulation";

it("ignores invalid, zero elapsed and backwards samples while retaining the last valid timestamp", () => {
  const clock = new FixedStepClock();
  for (const invalid of [NaN, Infinity, -20])
    expect(clock.advance(invalid)).toBe(0);
  expect(clock.advance(1000)).toBe(0);
  for (const timestamp of [1000, 990, NaN, Infinity]) {
    expect(clock.advance(timestamp)).toBe(0);
    expect(clock.elapsedSeconds).toBe(0);
  }
  expect(clock.advance(1017)).toBe(1);
  expect(clock.elapsedSeconds).toBeCloseTo(0.017);
});

it.each([30, 60, 120])(
  "advances the same 60 ticks and walking distance at %i rendered FPS",
  (fps) => {
    const clock = new FixedStepClock();
    const sim = new PlayerWorldSimulation(clock.stepSeconds);
    for (let frame = 0; frame <= fps; frame++) {
      const steps = clock.advance((frame * 1000) / fps);
      for (let i = 0; i < steps; i++)
        sim.step({ right: 1, forward: 0, sprint: false });
    }
    expect(sim.ticks).toBe(60);
    expect(sim.seconds).toBe(1);
    expect(Math.hypot(sim.player.x, sim.player.z)).toBeCloseTo(4);
    sim.reset();
    expect([sim.ticks, sim.seconds, sim.player.x]).toEqual([0, 0, 0]);
  },
);

it("clamps long frame gaps and discards only excess whole ticks", () => {
  const clock = new FixedStepClock();
  clock.advance(0);
  clock.advance(8);
  expect(clock.advance(100_008)).toBe(5);
  expect(clock.remainderSeconds).toBeCloseTo(0.008);
  expect(clock.advance(100_017)).toBe(1);
  expect(clock.remainderSeconds).toBeLessThan(clock.stepSeconds);
});

it("applies the frame delta limit even when the update budget is higher", () => {
  const clock = new FixedStepClock(0.01, 0.25, 100);
  clock.advance(0);
  expect(clock.advance(1000)).toBe(25);
  expect(clock.remainderSeconds).toBe(0);
});

it("recognizes a floating-point boundary and clears the baseline and remainder on reset", () => {
  const clock = new FixedStepClock();
  clock.advance(0);
  expect(clock.advance(1000 / 60 - 1e-10)).toBe(1);
  clock.advance(20);
  expect(clock.remainderSeconds).toBeGreaterThan(0);
  clock.reset();
  expect(clock.remainderSeconds).toBe(0);
  expect(clock.advance(10000)).toBe(0);
  expect(clock.advance(10001)).toBe(0);
});

it.each([
  [0, 0.25, 5],
  [NaN, 0.25, 5],
  [0.01, -1, 5],
  [0.01, Infinity, 5],
  [0.01, 0.25, 1.5],
  [0.01, 0.25, 0],
  [Number.MIN_VALUE, 0.25, 5],
])(
  "rejects an invalid clock configuration (%s, %s, %s)",
  (step, clamp, max) => {
    expect(() => new FixedStepClock(step, clamp, max)).toThrow(RangeError);
  },
);
