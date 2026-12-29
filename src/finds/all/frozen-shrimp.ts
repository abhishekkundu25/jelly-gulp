import { clamp, ease } from "../../core.ts";
import { mixed, type Dye, type Form } from "../../looks/form.ts";
import { shrimp } from "../../looks/shrimp.ts";
import { solidsIn } from "../../seas/stands.ts";
import { dances, glad, isSeen, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How wide it is there. */
const FROZEN = { wide: 0.95 } as const;
const MINT: Dye = [150, 226, 246], SNOW: Dye = [240, 250, 255], SKY: Dye = [72, 176, 236], BLUSH: Dye = [255, 196, 190], COLD = [0.55, 0.85, 1.0] as const, WARM = [1.0, 0.62, 0.55] as const;
/** The same shrimp in another skin: `low` below and `high` on its back. In the ice it is pale and blue, and once it is out it gets its colour back. */
function dressed(low: Dye, high: Dye, milk: number): Form {
  const form = shrimp();
  return form.changed(() => { /* The shrimp is there already. */ }, () => {
    const { colour, position, place } = form;
    for (let i = 0; i < colour.length / 4; i++) {
      if (place[4 * i + 1]! > 2.5) continue;
      const dye = mixed(low, high, clamp(0.5 + 0.9 * position[3 * i + 1]!));
      for (let k = 0; k < 3; k++) colour[4 * i + k] = dye[k]!;
      colour[4 * i + 3] = 0;
      if (place[4 * i + 1]! < 0.5) place[4 * i + 2] = milk;
    }
    // A scarf, wound round its neck twice: it had been cold for long.
    for (const [i, dye] of [SKY, SNOW, SKY].entries()) {
      const way = 0.50 + 0.13 * i, r = 0.607, x = 0.08 + 1.12 * r * Math.cos(way), y = -0.18 + r * Math.sin(way), wide = 0.300 - 0.008 * i;
      form.string((t) => { const a = Math.PI * (t - 0.5) * 1.06; return [x + wide * Math.cos(way) * Math.sin(a), y + wide * Math.sin(way) * Math.sin(a), wide * Math.cos(a)]; }, 0.052, { dye, milk: 0.95, sugar: 0.4 }, 26);
    }
  });
}
function begins({ truth, side }: Where): Play | null {
  const edge = truth.view.x + side * (0.5 * truth.view.wide + 1), all = [edge, edge + side * 46] as const;
  // Rather in one of those in which nobody else is frozen (src/rules/crowd.ts), if there is one not too far off. In the others it sits at the end.
  const floe = solidsIn(truth, Math.min(...all), Math.max(...all)).filter(({ id, x, long, kind }) => kind === "floe" && !truth.cracks?.get(id) && side * (x - edge) > 1.5 + (id % 3 ? long : 0)).sort((a, b) => side * (a.x - b.x) + 26 * (Number(a.id % 3 !== 0) - Number(b.id % 3 !== 0)))[0];
  if (!floe) return null;
  let x = floe.x - (floe.id % 3 ? 0.62 * side * floe.long : 0), y = floe.under + 0.48 * floe.thick, part = 0, roll = -side, shakes = 0;
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      shakes = Math.max(0, shakes - dt);
      if (since >= 0) { const [toX, toY] = dances(you, since, x > you.x ? 0.4 : 2.7, 1.5), k = ease(dt, since < 0.35 ? 0.5 : 0.12), was = x; x += (toX - x) * k, y += (toY - y) * k; return void (Math.abs(x - was) > 0.01 && (roll = Math.sign(x - was))); }
      const now = Math.min(1, truth.cracks?.get(floe.id) ?? 0);
      if (now > part) shakes = 0.6, does.calm(2);
      part = now;
    },
    pieces(time, since): Piece[] {
      const isOut = since > 0.12, shivers = since < 0 ? 0.02 * Math.sin(38 * time) * Number(shakes > 0 || Math.sin(0.9 * time) > 0.93) : 0;
      return [{ kind: isOut ? "shrimp-warm" : "shrimp-frozen", x: x + shivers, y, width: FROZEN.wide * glad(since, 0.35), pitch: since < 0 ? 0.12 : 0.2 * Math.sin(9 * since), roll, beat: since < 0 ? 1 : 16 * time, heart: isOut ? [0.8, 0.3, 0.2] : [0.05, 0.2, 0.3], isBefore: since >= 0 && y < truth.you.y }];
    },
    shines: (time, since) => (isSeen(truth, x, y, 4) ? [{ x, y, size: 3, much: 0.30 + 0.16 * Math.sin(1.9 * time) + 0.3 * part, light: since < 0 ? COLD : WARM }] : []),
  };
}
const kind = (make: () => Form) => ({ make, tall: 1.05, shows: 0.30, heart: [0.1, 0.1, 0.5] as const });
export const find: Find = {
  kinds: { "shrimp-frozen": kind(() => dressed(MINT, SNOW, 0.5)), "shrimp-warm": kind(() => dressed(BLUSH, SNOW, 0.3)) }, begins,
  sits: (time) => [{ kind: "shrimp-warm", x: 0, y: 0.02 + 0.02 * Math.sin(2 * time), width: 0.80, beat: 5 * time, pitch: 0.05 * Math.sin(1.4 * time), heart: [0.6, 0.2, 0.15] }],
};
