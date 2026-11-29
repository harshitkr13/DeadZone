export const CUBE_RADIANS_PER_SECOND = Math.PI / 2;

export class DevelopmentSimulation {
  ticks = 0;
  constructor(readonly stepSeconds: number) {}

  get seconds() {
    return this.ticks * this.stepSeconds;
  }
  get rotation() {
    return (this.seconds * CUBE_RADIANS_PER_SECOND) % (2 * Math.PI);
  }

  step() {
    this.ticks++;
  }
  reset() {
    this.ticks = 0;
  }
}
