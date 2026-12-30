/** Everything in seconds, and in pictures where that is said. */
const PACE = {
  /** So many of the last pictures are looked at, and with so many late ones among them the picture gets a step less sharp. */
  sees: 120, late: 9,
  /** One step, on each side of the picture: a quarter fewer points. Never fewer than this for each point of the page. */
  step: 0.87, least: 0.75,
  /** After a step nobody looks for so long. */
  rests: 1,
  /** With fewer late ones than this among them for so long it tries one step up: one in a hundred is late on any phone. If that is too much again so soon, it goes back and tries no more. */
  good: 5, climbs: 60, falls: 20,
  /** After two steps down so much of the delay has to be gone at least. Or points are not the reason, and it is sharp again, for so long. Only steps that follow each other so soon tell that: a phone that gets warm needs the next one later. */
  helps: 0.25, gives: 60, follows: 8,
  /** A picture is late when it took so many times as long as the screen usually takes for one, and never when it came sooner than this. */
  longer: 1.5, soon: 0.021,
  /** So many late ones in a row may be the beginning of another rhythm: that is waited for, and after so many that all took as long, give or take a part of that, it is one. */
  alike: 5, spread: 0.12, rhythm: 40,
  /** A regular rhythm slower than this, for so long, is a phone that saves its battery, or one that can do no more. Two steps down tell which: after so many pictures one took no more than such a part of the time, or it is sharp again and never asked any more. */
  slow: 0.025, asks: 3, answers: 60, quicker: 0.8,
} as const;

/**
 * Trades sharpness for smoothness, a small step at a time, for a phone that gets warm. What counts is the rhythm of the screen itself: one that has too much to do shows some pictures in time and some
 * late. A regular 30 a second may be all that a weak phone can do, or a phone that saves its battery, with which nothing is wrong: that is tried once.
 */
export function pace() {
  let share = 1, limit = 1, rest = 0.2, fine = 0, risen = Infinity, sharp = 0, since = Infinity, steps = 0, from = 1, first = 0;
  /** Seconds of a slow rhythm, and as two steps down are tried: how sharp it was before that, and how long a picture took. */
  let slow = 0, asked: { readonly share: number; readonly gap: number } | null = null, isSaving = false;
  let gaps: number[] = [], lates: number[] = [], rhythm = 0, alike = 0, was = 0;
  function forgets(seconds: number): void { gaps = [], lates = [], rest = seconds, alike = was = 0; }
  /** How much longer than the rhythm of the screen one of these took on average. */
  const delay = (): number => gaps.reduce((sum, gap) => sum + Math.max(0, gap - rhythm), 0) / gaps.length;
  function goes(to: number): true { return (share = to), (fine = since = slow = 0), forgets(PACE.rests), true; }
  return {
    /** What is left of the full sharpness, on each side. */
    get share(): number { return share; },
    /** The next pictures may be late for another reason, such as a new size. */
    rest: (): void => forgets(0.2),
    /** Counts a picture that came `gap` after the last one. `isCalm`: nothing great goes on, and nobody sees a step. `full` are the points for each one of the page when it is sharp. Tells whether it is another share now. */
    took(gap: number, isCalm: boolean, full: number): boolean {
      if (!isCalm || (rest -= gap) > 0) return false;
      if (gaps.length === PACE.sees) gaps.shift(), lates.shift();
      gaps.push(gap);
      // The quickest tenth of them: also a chip that is a little too slow is in time now and then.
      if (gaps.length % 10 === 0 || gaps.length === PACE.sees) rhythm = [...gaps].sort((a, b) => a - b)[Math.floor(gaps.length / 10)]!;
      const isLate = gap > Math.max(PACE.soon, PACE.longer * (rhythm || gap));
      lates.push(Number(isLate));
      // One that does not fit does not end a row of many that do.
      if (isLate && Math.abs(gap - was) < PACE.spread * was) alike++; else if ((alike = Math.max(0, alike - 3)) === 0) was = gap;
      if (asked) {
        if (gaps.length < PACE.answers) return false;
        const { share: before, gap: took } = asked, isQuicker = gaps.reduce((a, b) => a + b, 0) / gaps.length < PACE.quicker * took;
        return (asked = null), (steps = 0), (isSaving = !isQuicker), isQuicker ? (forgets(0), false) : goes(before);
      }
      if (alike >= PACE.rhythm) {
        // It has just tried to be sharper, and that is too much for it, as regular as it is.
        if (risen < PACE.falls) return goes((limit = share * PACE.step));
        return (rhythm = gap), forgets(0), false;
      }
      const late = lates.reduce((a, b) => a + b, 0);
      risen += gap, since += gap, sharp -= gap, fine = late < PACE.good ? fine + gap : 0;
      // As long as none of the last ones was in time it may be the beginning of another rhythm.
      if (gaps.length >= PACE.alike && !lates.slice(-PACE.alike).includes(0)) return false;
      slow = rhythm > PACE.slow && late < PACE.good ? slow + gap : 0;
      if (slow > PACE.asks && !isSaving && share * PACE.step ** 2 >= PACE.least / full) return (asked = { share, gap: rhythm }), goes(share * PACE.step ** 2);
      if (late >= PACE.late && gaps.length === PACE.sees && sharp <= 0) {
        // It has just tried to be sharper.
        if (risen < PACE.falls) limit = share * PACE.step;
        if (since > PACE.follows) steps = 0;
        if (!steps) from = share, first = delay();
        else if (steps % 2 === 0 && delay() > (1 - PACE.helps) * first) return (steps = 0), (sharp = PACE.gives), goes(from);
        const to = Math.max(share * PACE.step, PACE.least / full);
        return to < share && (steps++, goes(to));
      }
      if (fine < PACE.climbs || share >= limit) return false;
      return (steps = 0), (risen = 0), goes(Math.min(limit, share / PACE.step));
    },
  };
}
