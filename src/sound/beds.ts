import { dice, mix } from "../core.ts";
import type { voices } from "./voices.ts";

const major = [0, 2, 4, 7, 9], minor = [0, 3, 5, 7, 10], suspended = [0, 2, 5, 7, 9];
// Tonic, scale, phrase, stereo width, seconds between notes, water resonance.
export const seas = [
  [196, major,     [0, 3, 5, 2, 4, 3, 1, 5, 3, 2, 0, 4], .37, 2.3, 560],
  [220, minor,     [0, 4, 3, 6, 3, 1, 5, 4, 0, 3, 2, 1], .46, 2.2, 690],
  [196, suspended, [0, 1, 3, 0, 2, 3, 1, 4, 2], .26, 2.5, 340],
  [220, major,     [0, 2, 5, 3, 6, 4, 2, 3, 5, 1], .48, 1.9, 940],
  [247, suspended, [5, 3, 1, 3, 0, 5, 4, 1, 2], .68, 3.1, 760],
  [185, minor,     [0, 5, 6, 4, 3, 1, 3, 4, 0, 1, 3], .45, 3.5, 275],
  [196, major,     [0, 3, 4, 5, 8, 5, 2, 4, 3], .93, 3.4, 455],
  [220, suspended, [5, 1, 4, 3, 6, 3, 0], .72, 4.8, 320],
  [196, suspended, [0, 1, 3, 5, 3, 1, 0, 4, 3, 0], .65, 3.8, 385],
  [165, minor,     [0, 3, 0, 4, 3, 1, 0, 5, 1], .86, 4.9, 230],
  [185, minor,     [1, 0, 3, 1, 4, 3, 0, 1], .21, 3.6, 190],
  [196, minor,     [0, 1, 3, 5, 0, 4, 1, 0, 3], .71, 3.3, 535],
  [196, major,     [5, 3, 0, 2, 3, 0], .8, 3.1, 420],
] as const;

export function beds({ tone, noise, plop }: ReturnType<typeof voices>, pitch: (n: number) => number) {
  const random = dice(9102);
  let beat = 0, nextWave = 0, nextNote = 0, thunder = 0;

  function play(at: number, depth: number, here: number) {
    if (at < nextWave && at < nextNote) return;
    const [, , phrase, width, pace, water] = seas[depth];
    const reef = depth === 0 ? 1 - Math.abs(here - 1) : 0, blue = Math.max(0, here - 1);
    const second = Math.min(here, 1), end = depth === 12;
    const spread = depth === 0 ? width + .26 * here : mix(width, width > .7 ? width - .22 : width + .19, second);
    if (at >= nextWave) {
      const x = (random() * 2 - 1) * spread;
      const high = depth ? water * (1 + .43 * second) : water + 330 * reef - 240 * blue;
      noise(at, x, high * (.33 + .3 * random()), high * (1 + .38 * random()), end ? .086 : .135, end ? 3 : 1.3, 1.2);
      nextWave = at + 1.7 + random();
      if (depth === 11 && at >= thunder) {
        noise(at, x, 260, 54, .43, .34, 1.45);
        tone(at + .27, -x, 54, .105, .59, 1.17, 87, .51);
        thunder = at + 12 + random() * 15;
      }
    }
    if (at < nextNote) return;
    const d = phrase[beat++ % phrase.length], x = spread * Math.sin(beat * 2.4), hz = pitch(d);
    if (end) {
      // The first swell starts in the crown and carries on across the scene change.
      // Keep the moving voice above the bass so small speakers can carry it.
      nextNote = at + pace + random() * .36;
      tone(at, x, hz, .045, 3.2, 2.37);
      tone(at + .23, -x, pitch(Math.min(d + 3, 7)) / 2, .036, 3.3, 2.5);
      return;
    }
    nextNote = at + pace + random() * 2.6 - (depth ? .51 * second : .58 * reef);
    if (!depth) {
      if (blue < 1) tone(at, x, hz, .052 * (1 - blue), .71 - .42 * reef, .88);
      if (blue > 0) tone(at, x, hz / 2, .066 * blue, .91, 1.28);
      if (beat % 3 === 1 || blue > .5) tone(at + .29, -x, pitch(3 + d) / 2, .039, .86, 1.08);
      if (reef > 0) {
        tone(at + .17, -x, hz * 2, .024 * reef, .045, .33);
        tone(at + .49, x, pitch(d + 7), .016 * reef, .073, .41);
      }
      return;
    }

    // Let the first notes die away as their answers come closer or move out.
    const low = depth >= 5, large = depth === 6 || depth === 9;
    const level = depth === 7 ? .036 : low ? .07 : .047;
    tone(at, x, low ? hz / 2 : hz, level, large ? 1.55 : .68, large ? 1.69 : 1.02);
    if (large || beat % 3 === 1) tone(at + .39, -x, pitch(d + 3) / 2, level * .61, .96, 1.34);
    const answer = pitch(d + 5), gain = .018 + .018 * second;
    switch (depth) {
      case 1: // Coral
        tone(at + .29, -x, answer, gain, .09, .43);
        tone(at + .75, x, pitch(d + 7), gain * .61, .12, .53);
        break;
      case 2: // Kelp stems
        tone(at, x, hz, .081, .009, .073, hz * 1.16);
        tone(at + .28, -x, pitch(d + 3), gain * 1.3, .009, .105);
        noise(at, x, 880, 300, .07, .011, .096);
        break;
      case 3: // Soda
        noise(at, x, 950, 2500, .057, .21, .27);
        plop(at + .07, -x, 1.87, .054);
        plop(at + .27, -x, 2.41, gain);
        break;
      case 4: // Glass
        tone(at, -x, answer, gain, .024, 1.37);
        tone(at, x, answer * 2.012, .009, .014, .45);
        break;
      case 5: // Timbers and a distant music box
        if (beat % 3 === 1) {
          tone(at + .3, x, 105, .046, .27, .38, 166, .31);
          noise(at + .35, x, 310, 160, .12, .19, .28);
        } else {
          tone(at, x, answer, gain * .53, .013, .47);
          tone(at + .61, -x, pitch(d + 6), gain * .41, .013, .57);
        }
        break;
      case 6: case 9: // Open blue and great deep
        tone(at + .61, -x, hz * (depth === 6 ? 1.001 : .501), gain * 1.24, 1.21, 1.74);
        break;
      case 7: // Scattered lights
        tone(at + random(), -x, answer, gain * .72, .1, .63);
        break;
      case 8: // A shoreward answer, below the whale's song
        tone(at + .49, -x, pitch(d + 3) / 2, gain, .98, 1.39, hz / 2, .46);
        break;
      case 10: // Close walls
        tone(at + .14, -x, hz / 2, gain, .12, .44);
        break;
      case 11:
        noise(at, -x, 340, 940, gain * 4, 1.13, .97);
        break;
    }
  }

  return {
    play,
    begin(at: number) { beat = 0; nextWave = at + .16; nextNote = at + .36; thunder = at + 2; },
    cross(at: number) { nextNote = Math.min(nextNote, at + 1.3); },
    hush(at: number) { nextNote = Math.max(nextNote, at + 2.6); nextWave = Math.max(nextWave, at + 1.7); },
  };
}
