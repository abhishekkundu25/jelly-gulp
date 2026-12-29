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
  const singing: { pan: StereoPannerNode; volume?: GainNode; floor: number }[] = [];
  let next = 0, steer = 0, until = 0;
  let echoes: ((now: number) => void) | undefined;

  function sing(at: number, of: string, side: number, rests: boolean, near?: number) {
    if (!songs[of]) return;
    const [step, octave, ...notes] = songs[of], whale = of === "blue";
    const length = step * (notes.length - 1), level = (rests ? .54 : 1) * (octave === 4 ? .27 : octave === 1 ? .135 : .19);
    next = at + (whale ? 5.3 : 10.6);
    singing.length = 0;
    until = at + length + 1.4;
    function breath(start: number, ratio: number, strength: number) {
      const hz = (n: number) => pitch(n) / octave * ratio;
      // A far song keeps its main line. Bass and glints come into focus on approach.
      const floor = ratio === 1 ? .54 : .13;
      const range = near === undefined ? undefined : floor + (1 - floor) * near;
      const voice = band.tone(start, side, hz(notes[0]), level * strength, length * .51, length * .49, undefined, undefined, range);
      if (!voice) return;
      const contour = new Float32Array(6 * (notes.length - 1) + 1);
      contour[0] = hz(notes[0]);
      for (let i = 1; i < notes.length; i++) {
        const begin = 6 * (i - 1), from = contour[begin], to = hz(notes[i]);
        for (let j = 1; j <= 5; j++) contour[begin + j] = from + (to - from) * (j / 5);
        contour[begin + 6] = to * (i % 2 ? 1.012 : .988);
      }
      voice.source.frequency.setValueCurveAtTime(contour, start, length);
      if (rests || near !== undefined) singing.push({ pan: voice.pan, volume: voice.volume, floor });
      else voice.pan.pan.setValueAtTime(side, start).linearRampToValueAtTime(-side, start + length + .4);
    }
    breath(at, 1, 1);
    // Start the breath and the two later overtones in separate pictures.
    let air = true, low = whale || of === "kraken", high = true;
    echoes = now => {
      if (air && now > at) {
        band.noise(now, side, 140, 390, .48 * level, length * .49, .53);
        air = false;
      } else if (low && now >= at + .32) {
        breath(now, whale ? .5 : 1.502, .57);
        low = false;
      } else if (high && now >= at + (whale ? .67 : .18)) {
        breath(now, octave === 1 ? .5 : 2.004, whale ? .45 : .32);
        high = false;
      }
      if (!low && !high) echoes = undefined;
    };
  }

  function guide(at: number, of: string, x: number, near?: number) {
    if (near === undefined && at >= next) sing(at, of, x, true);
    if (at < until && at >= steer) {
      for (const { pan, volume, floor } of singing) {
        pan.pan.setTargetAtTime(x, at, .082);
        if (volume && near !== undefined) volume.gain.setTargetAtTime(floor + (1 - floor) * near, at, .18);
      }
      steer = at + .09;
    }
  }
  return {
    sing, guide,
    step(at: number) { echoes?.(at); },
    clear() { singing.length = 0; steer = next = 0; echoes = undefined; },
  };
}
