import type { GameEvent } from "../contract.ts";
import type { createCrowd } from "./crowd.ts";
import type { World } from "./world.ts";

/** The first run of a life teaches by doing: one new thing at a time, each waits until the one before is done, or until so many seconds have passed. */
const STEPS = ["beans", "shoal", "even", "hunter", "sock"] as const, LONGEST = { beans: 10, shoal: 4, even: 9, hunter: 16, sock: 22 } as const;
export type Lesson = (typeof STEPS)[number] | null;

export function createLesson(world: World, crowd: ReturnType<typeof createCrowd>) {
  let at = STEPS.length as number, since = 0, eaten = 0, pupil = 0, isDone = false;
  const is = (): Lesson => STEPS[at] ?? null;
  return {
    get now() { return is(); },
    begin(isWanted: boolean): void { at = isWanted ? 0 : STEPS.length, since = eaten = pupil = 0, isDone = false; },
    hears(event: GameEvent): void {
      if (event.kind === "gulp") eaten++;
      if ((is() === "even" && event.kind === "bump") || (is() === "sock" && event.kind === "sock" && event.state === "done")) isDone = true;
    },
    step(dt: number): void {
      const step = is();
      if (!step) return;
      const { truth: { giant, inside }, you, creatures } = world, one = creatures.find(({ id }) => id === pupil);
      if (inside) return;
      // What this place does not have comes later by itself.
      if ((step === "even" && !crowd.has("even")) || (step === "sock" && !crowd.has("large"))) return void (at++, since = pupil = 0);
      since += dt, isDone ||= since > LONGEST[step];
      if (step === "beans") isDone ||= eaten >= 3;
      else if (step === "shoal") { if (!pupil) pupil = crowd.come("food", "ahead"); isDone ||= eaten >= 6; }
      else if (step === "even") {
        // The great one passes in peace first.
        if (!pupil) { if (giant.state !== "far") return void (since = 0); pupil = crowd.come("even", "ahead"); }
      } else if (step === "hunter") {
        if (!pupil) pupil = crowd.come("hunter", "slow"), since = 0;
        isDone ||= !!pupil && (!one || one.rushes > 0 && one.mood !== "rushes" || one.fit === "food");
      } else if (!pupil || !one || Math.hypot(one.x - you.x, one.y - you.y) > 17) pupil = crowd.come("large", "ahead");
      if (isDone) at++, since = pupil = 0, isDone = false;
    },
  };
}
