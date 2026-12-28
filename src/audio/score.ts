import type { Cue } from "./synthesis";
export const themes = {
  menu: [78, [0, 7, 3, 10], [12, 19, 15, 10, 14, 7]],
  field: [96, [0, -2, 5, 3], [7, 12, 14, 3, 10, 7]],
  tension: [112, [0, 3, -2, -5], [12, 10, 15, 7, 6, 3]],
  boss: [128, [0, 1, -5, -2], [7, 13, 12, 6, 3, 1]],
  victory: [96, [3, 8, 10, 3], [12, 16, 19, 14, 21, 19]],
  defeat: [64, [0, -5, -2, -9], [15, 10, 7, 3, 5, 0]],
} as const;
export type Theme = keyof typeof themes;
export function score(
  theme: Theme,
  index: number,
  play: (cue: Cue, semitones: number) => void,
) {
  const [, roots, notes] = themes[theme],
    beat = index % 16,
    bar = Math.floor(index / 16);
  const root = roots[bar % 4],
    urgent = theme === "boss" || theme === "tension";
  if (beat === 0) {
    play("pad", root);
    play("pad", root + 7);
  }
  if ([0, 6, 10].includes(beat) || (urgent && beat === 13))
    play("bass", root + (beat === 10 ? 7 : 0));
  if ([2, 5, 9, 14].includes(beat) && !(bar % 2 && beat === 5))
    play("bell", notes[(bar * 4 + Math.floor(beat / 3)) % notes.length] - 12);
  if (theme !== "defeat" && theme !== "menu") {
    if (beat % 8 === 0 || (urgent && beat % 4 === 0))
      play("drum", theme === "boss" ? -3 : 0);
    if (beat % (urgent ? 2 : 4) === 1) play("hat", beat % 3);
  }
}
