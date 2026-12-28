// Seconds, initial and final Hz, noise fraction, relative level, optional echo delay.
type Patch = readonly [number, number, number, number, number, number?];
export const patches = {
  click: [0.078, 720, 420, 0.09, 0.24],
  buy: [0.26, 460, 920, 0.02, 0.36, 0.08],
  pickup: [0.17, 820, 1240, 0.04, 0.29],
  step: [0.13, 142, 56, 0.53, 0.23, 0.03],
  sprint: [0.12, 174, 65, 0.58, 0.31, 0.025],
  pistol: [0.24, 410, 62, 0.63, 0.86, 0.047],
  carbine: [0.14, 285, 85, 0.71, 0.56, 0.025],
  scatter: [0.52, 152, 36, 0.68, 0.98, 0.06],
  pulse: [0.43, 1120, 88, 0.1, 0.63, 0.056],
  latch: [0.18, 368, 127, 0.54, 0.4, 0.065],
  loaded: [0.16, 180, 495, 0.39, 0.45, 0.055],
  empty: [0.06, 800, 250, 0.55, 0.27],
  target: [0.13, 119, 43, 0.48, 0.35],
  cover: [0.205, 1610, 670, 0.38, 0.25, 0.027],
  energyHit: [0.38, 547, 53, 0.32, 0.62, 0.067],
  bolt: [0.21, 678, 212, 0.08, 0.34],
  hurt: [0.29, 179, 52, 0.28, 0.76, 0.07],
  down: [0.4, 310, 42, 0.47, 0.55],
  shutdown: [1.27, 345, 29, 0.44, 0.91, 0.16],
  wave: [0.45, 205, 412, 0.03, 0.35, 0.095],
  clear: [0.58, 294, 588, 0.02, 0.37, 0.14],
  defeat: [1.2, 165, 34, 0.24, 0.77, 0.17],
  pursue: [0.28, 154, 285, 0.44, 0.39],
  rush: [0.19, 490, 782, 0.25, 0.4, 0.04],
  brute: [0.56, 70, 145, 0.39, 0.68, 0.14],
  pressure: [0.49, 330, 880, 0.62, 0.45],
  engine: [0.62, 79, 207, 0.18, 0.61, 0.11],
  dash: [0.39, 396, 68, 0.6, 0.62],
  press: [0.59, 120, 53, 0.55, 0.72, 0.132],
  charge: [0.8, 139, 391, 0.15, 0.64, 0.19],
  shock: [0.95, 80, 438, 0.12, 0.64, 0.21],
  slam: [0.86, 120, 28, 0.46, 0.92, 0.1],
  aimed: [0.66, 590, 882, 0.03, 0.39, 0.128],
  radial: [0.94, 287, 1150, 0.04, 0.43, 0.115],
  strike: [0.18, 258, 57, 0.6, 0.39],
  tread: [0.33, 91, 42, 0.34, 0.4, 0.08],
  servo: [0.16, 364, 153, 0.27, 0.21],
  bass: [0.53, 55, 55, 0, 0.33],
  bell: [0.91, 440, 440, 0, 0.18],
  pad: [2.35, 220, 220, 0, 0.15],
  drum: [0.25, 132, 39, 0.09, 0.45],
  hat: [0.092, 440, 275, 0.91, 0.135],
} as const satisfies Record<string, Patch>;
export type Cue = keyof typeof patches;
export type Site = "yard" | "station" | "depot";
export const rate = 22050;
const tau = 2 * Math.PI;
export function synth(context: BaseAudioContext, key: Cue | Site) {
  const bed = key === "yard" || key === "depot" || key === "station";
  const [duration, hz, to, grit, level, echo = 0]: Patch = bed
    ? [6, 0, 0, 0, 0]
    : patches[key];
  const buffer = context.createBuffer(1, Math.ceil(duration * rate), rate);
  const data = buffer.getChannelData(0);
  let phase = 0,
    seed = 319,
    low = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      x = t / duration;
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    const noise = seed / 2147483648;
    low += 0.065 * (noise - low);
    if (bed) {
      const swell = 0.5 - 0.5 * Math.cos(tau * x);
      const fade = Math.min(1, x * 35, (1 - x) * 35);
      const motor = key === "station" ? 49 : key === "yard" ? 83 : 37;
      const cycle = t % (key === "station" ? 2 : 3);
      const clang = Math.min(1, cycle * 60) * Math.exp(-cycle * 3);
      data[i] =
        fade *
        ((key === "yard" ? 0.29 : 0.12) * low * (0.45 + swell) +
          Math.sin(tau * motor * t) * (0.026 + 0.016 * swell) +
          Math.sin(tau * motor * 2 * t) * 0.013 +
          clang *
            (key === "station"
              ? noise * 0.05
              : Math.sin(tau * (key === "yard" ? 641 : 196) * t) * 0.049));
      continue;
    }
    const tone = key === "pad" || key === "bell" || key === "bass";
    const rise = to > hz;
    phase +=
      (tau * (to + (hz - to) * (rise ? 1 - x : Math.exp(-7 * x)))) / rate;
    const attack =
      key === "pad" ? 0.25 : rise && duration > 0.3 ? 0.075 : 0.003;
    const env =
      Math.min(t / attack, 1) *
      Math.min(1, (1 - x) * 14) *
      Math.exp(-(key === "pad" ? 1.4 : rise ? 1.65 : 5.2) * x);
    const wave =
      Math.sin(phase) +
      0.29 * Math.sin(phase * (tone ? 2.003 : 2.43)) +
      0.13 * Math.sin(phase * 3.01);
    const body = (1 - grit) * wave + grit * (noise * 0.56 + low * 1.9);
    data[i] =
      level * env * body +
      (echo && i >= Math.round(echo * rate)
        ? data[i - Math.round(echo * rate)] * 0.32 * Math.min(1, 15 * (1 - x))
        : 0);
  }
  return buffer;
}
