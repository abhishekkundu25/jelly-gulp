import type { voices } from "./voices.ts";

// Seconds between pitch marks, octave divisor, and the shape of each breath.
// The same contour comes back more softly from the resting place.
const songs: Record<string, number[]> = {
  carp:     [.23, 2, 0, 3, 3, 3, 1, 0],
  seahorse: [.14, 1, 3, 5, 6, 5, 3, 5, 6, 8],
  turtle:   [.32, 4, 5, 5, 3, 3, 0, 0],
  croc:     [.16, 4, 0, 3, 0, 3, 0, 5, 5, 3],
  narwhal:  [.28, 1, 0, 3, 5, 8, 8, 8],
  manta:    [.33, 2, 1, 3, 5, 6, 5, 3, 1],
  lochie:   [.21, 2, 5, 1, 1, 3, 6, 8, 6, 5],
  sunfish:  [.35, 2, 0, 0, 5, 5, 5, 3],
  blue:     [.38, 2, 0, 1, 6, 6, 5, 3, 0, 1, 1],
  serpent:  [.19, 2, 3, 5, 3, 1, 3, 5, 6, 5, 3, 0],
  giantsquid: [.13, 2, 8, 6, 5, 5, 3, 5, 3, 1, 0],
  kraken:   [.41, 4, 3, 0, 0, 3, 5, 3, 0],
};

export function calls(band: ReturnType<typeof voices>, pitch: (n: number) => number) {
  const singing: StereoPannerNode[] = [];
  let next = 0, steer = 0, until = 0;

  function sing(at: number, of: string, side: number, rests: boolean) {
    if (!songs[of]) return;
    const [step, octave, ...notes] = songs[of], whale = of === "blue";
    const length = step * (notes.length - 1), level = (rests ? .54 : 1) * (octave === 4 ? .27 : octave === 1 ? .135 : .19);
    next = at + (whale ? 5.3 : 10.6);
    singing.length = 0;
    until = at + length + 1.4;
    function breath(delay: number, ratio: number, strength: number) {
      const start = at + delay, hz = (n: number) => pitch(n) / octave * ratio;
      const voice = band.tone(start, side, hz(notes[0]), level * strength, length * .51, length * .49);
      if (!voice) return;
      const freq = voice.source.frequency.setValueAtTime(hz(notes[0]), start);
      for (let i = 1; i < notes.length; i++) {
        const t = start + i * step, f = hz(notes[i]);
        freq.exponentialRampToValueAtTime(f, t - step * .17).exponentialRampToValueAtTime(f * (i % 2 ? 1.012 : .988), t);
      }
      if (rests) singing.push(voice.pan);
      else voice.pan.pan.setValueAtTime(side, start).linearRampToValueAtTime(-side, start + length + .4);
    }
    breath(0, 1, 1);
    breath(whale ? .67 : .18, octave === 1 ? .5 : 2.004, whale ? .45 : .32);
    if (whale || of === "kraken") breath(.32, whale ? .5 : 1.502, .57);
    band.noise(at, side, 140, 390, .48 * level, length * .49, .53);
  }

  function guide(at: number, of: string, x: number) {
    if (at >= next) sing(at, of, x, true);
    if (at < until && at >= steer) {
      for (const node of singing) node.pan.setTargetAtTime(x, at, .082);
      steer = at + .09;
    }
  }
  return { sing, guide, clear() { singing.length = 0; steer = next = 0; } };
}
