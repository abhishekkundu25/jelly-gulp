import { clamp, smooth, wrap } from "../../core.ts";
import { Form, type Dye } from "../../looks/form.ts";
import { turned, WHITE } from "../../looks/lands/lathe.ts";
import { groundAt } from "../../seas/ground.ts";
import { solidsIn } from "../../seas/stands.ts";
import { far, FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How large it is, how high over the floor it floats, how near you swim round it, and how far round that has to be. To and fro over it counts as well. */
const BOX = { high: 1.35, over: 1.35, near: 2.7, turns: 1.9 * Math.PI, runs: 0.22 } as const;
const CREAM: Dye = [255, 246, 232], ROSE: Dye = [255, 126, 164], MINT: Dye = [150, 230, 206], SILVER: Dye = [214, 222, 246], LIGHT = [1.0, 0.80, 0.86] as const, NOTES = [[1, 0.42, 0.62], [0.45, 0.80, 1], [1, 0.72, 0.30], [0.55, 0.90, 0.55]] as const;
const HIGH = 0.46;
/** A round box of white chocolate with rose stripes, on three little feet. */
function box(): Form {
  const form = new Form();
  for (const x of [-0.36, 0, 0.36]) form.ball([x, 0.03, 0.12], [0.07, 0.06, 0.07], { dye: ROSE, milk: 0.85 }, 8, 12);
  turned(form, (u) => [0.50 * Math.min(1, 9 * u, 9 * (1 - u)) ** 0.5 * (1 + 0.03 * Math.cos(2 * Math.PI * u)), 0.06 + (HIGH - 0.06) * (1 - u)], { flat: 0.8, rows: 20, round: 40, paint: (_, a) => ({ dye: Math.cos(10 * a) > 0.05 ? CREAM : ROSE, milk: 0.9 }) });
  form.string((t) => { const a = 2 * Math.PI * t; return [0.505 * Math.cos(a), HIGH - 0.045 + 0.05 * Math.sin(a), 0.42 * Math.sin(a)]; }, 0.032, { ...WHITE, sugar: 0.7 }, 40);
  return form.string((t) => { const a = 2 * Math.PI * t; return [0.505 * Math.cos(a), 0.085 + 0.05 * Math.sin(a), 0.42 * Math.sin(a)]; }, 0.030, { dye: MINT, milk: 0.85, sugar: 0.5 }, 40);
}
/** Its key, whose stem is at 0: two round ears. */
function key(): Form {
  const form = new Form().string((t) => [-0.02, 0.16 * (2 * t - 1) * 0.2, 0], 0.035, { dye: SILVER, milk: 0.6 }, 5);
  for (const side of [-1, 1]) form.skin(26, 10, (u, a) => { const w = 2 * Math.PI * u, r = 0.095 + 0.034 * Math.cos(a); return [r * Math.cos(w) * 0.9, side * 0.125 + r * Math.sin(w), 0.034 * Math.sin(a)]; }, () => 0.03, () => ({ dye: SILVER, milk: 0.55 }), undefined, true);
  return form;
}
/** Who dances on it: a little fish that stands on its tail, in a skirt of rose petals. */
function dancer(): Form {
  const form = new Form().string((t) => [0, 0.02 + 0.30 * t, 0], 0.026, { dye: SILVER, milk: 0.6 }, 6);
  // Her skirt, in folds, with a rim of cream.
  form.skin(16, 44, (u, a) => { const r = 0.06 + 0.23 * u ** 0.8 * (1 + 0.10 * u * Math.cos(11 * a)); return [r * Math.cos(a), 0.33 - 0.11 * u ** 1.6 + 0.10 * r * Math.sin(a) + 0.02 * u * Math.cos(11 * a), 0.8 * r * Math.sin(a)]; }, () => 0.04, (u) => ({ dye: u > 0.86 ? CREAM : ROSE, milk: 0.88, sugar: 0.3 * u }));
  form.skin(24, 24, (u, a) => { const r = 0.165 * Math.sin(Math.PI * Math.min(1, 0.05 + 0.95 * u)) ** 0.72; return [r * Math.cos(a), 0.70 - 0.42 * u, 0.92 * r * Math.sin(a)]; }, () => 0.12, () => ({ dye: [255, 238, 222], milk: 0.80 }));
  for (const side of [-1, 1]) form.string((t) => [side * (0.14 + 0.13 * t), 0.47 + 0.22 * t - 0.05 * t * t, 0.03], 0.030, { dye: [255, 238, 222], milk: 0.8 }, 8);
  form.string((t) => { const k = 2 * t - 1; return [0.03 * k + 0.012, 0.485 + 0.012 * k * k, 0.150]; }, 0.007, { dye: [226, 90, 120], milk: 0.9 }, 6);
  return form.ball([0, 0.72, 0], [0.050, 0.055, 0.050], { dye: ROSE, milk: 0.9, sugar: 0.5 }, 9, 12).eye([-0.055, 0.555, 0.135], 0.040).eye([0.070, 0.555, 0.130], 0.040);
}
const NOTE = { milk: 0.92, sugar: 0.2 } as const;
/** A note of marzipan, its head at 0. */
const note = (): Form => new Form().skin(16, 20, (u, a) => { const r = Math.sin(Math.PI * u), x = 0.24 * Math.cos(Math.PI * u), y = 0.17 * r * Math.cos(a); return [0.92 * x - 0.38 * y, 0.38 * x + 0.92 * y, 0.14 * r * Math.sin(a)]; }, () => 0.1, () => NOTE)
  .string((t) => [0.20, 0.06 + 0.84 * t, 0], 0.036, NOTE, 10).string((t) => [0.20 + 0.30 * Math.sin(1.7 * t), 0.90 - 0.42 * t, 0], 0.050, NOTE, 14);
/** They rise from it one after the other while it plays. */
const notes = (x: number, y: number, high: number, time: number, much: number): Piece[] => (much > 0.02 ? [0, 1, 2, 3].map((i) => { const t = (0.55 * time + 0.25 * i) % 1, s = i % 2 ? 1 : -1; return { kind: "music-note", x: x + s * high * (0.30 + 0.75 * t) + 0.10 * high * Math.sin(7 * t + i), y: y + high * (0.75 + 1.15 * t), width: 0.42 * high * much * Math.sin(Math.PI * t) ** 0.6, pitch: 0.25 * Math.sin(5 * t + 2 * i), isFirm: true, dye: NOTES[i]! }; }) : []);
function boxAt(x: number, y: number, high: number, wound: number, dances: number, pitch = 0): Piece[] {
  const c = Math.cos(pitch), s = Math.sin(pitch), at = (dx: number, dy: number) => ({ x: x + high * (dx * c - dy * s), y: y + high * (dx * s + dy * c), width: high, isFirm: true });
  // As she turns she is broad and slim in turns.
  return [
    { ...at(0.545, 0.27), kind: "music-key", pitch: pitch + wound },
    { ...at(0, 0), kind: "music-box", pitch },
    { ...at(0, HIGH - 0.02 + 0.03 * Math.abs(Math.sin(2 * dances))), kind: "music-dancer", pitch: pitch + 0.10 * Math.sin(dances), roll: Math.sin(dances) >= 0 ? 1 : -1 },
  ];
}
function begins({ truth, side }: Where): Play | null {
  const edge = truth.view.x + side * (0.5 * truth.view.wide + 1.5), all = [edge, edge + side * 44] as const;
  // On the floor of a room of the ship: below its middle deck.
  const deck = solidsIn(truth, Math.min(...all), Math.max(...all)).filter(({ kind, x, under, long, thick }) => kind === "cabin" && long > 2 * thick && under - groundAt(x) < 6 && side * (x - edge) > 0).sort((a, b) => side * (a.x - b.x))[0];
  if (!deck) return null;
  // Beside the lamp that hangs in the middle, on the side from which you come.
  const x = deck.x - side * 1.7, y = groundAt(x) + BOX.over;
  /** In its moment it comes forward, beside you. */
  let nowX = x, nowY = y, aside = 0, was = NaN, wound = 0, part = 0, dancing = 0;
  return {
    get x() { return nowX; }, get y() { return nowY + 0.4; }, get part() { return part; },
    step(dt, truth, _, does, since) {
      const { you } = truth;
      dancing += dt * (since < 0 ? 7 * smooth(0, 0.25, part) * Number(!Number.isNaN(was)) : 9);
      if (since >= 0) { aside ||= Math.sign(x - you.x) || 1; const k = 1 - Math.exp(-dt / 0.22); return void (wound += 5 * dt, nowX += (you.x + aside * (1.25 * you.width + 1.1) - nowX) * k, nowY += (Math.max(groundAt(nowX) + 0.5, you.y - 0.55) - nowY) * k); }
      const a = Math.atan2(you.y - y - 0.35, you.x - x), isNear = far(truth, x, y + 0.35) < BOX.near + 0.7 * you.width && !you.heldBy;
      if (isNear && !Number.isNaN(was)) { const by = Math.abs(clamp(wrap(a - was), -0.4, 0.4)); wound += by, part = Math.min(1, part + by / BOX.turns); if (part > 0.12) does.calm(1.5); } else part = Math.max(0, part - BOX.runs * dt);
      was = isNear ? a : NaN;
    },
    pieces(time, since) {
      const away = since < 0 ? 0 : smooth(FEAST - 0.5, FEAST, since), bob = 0.07 * Math.sin(1.3 * time), high = BOX.high * (since < 0 ? 1 : 1 + 0.45 * smooth(0, 0.5, since)) * (1 - away);
      return [...notes(nowX, nowY, high, time, since < 0 ? smooth(0.05, 0.4, part) : 1 - away), ...boxAt(nowX, nowY + bob + (since < 0 ? 0 : 0.25 * Math.abs(Math.sin(3.6 * since))), high, wound, dancing, 0.05 * Math.sin(1.1 * time) + (since < 0 ? 0 : 0.10 * Math.sin(7.2 * since)))].map((one) => ({ ...one, isBefore: since >= 0 }));
    },
    shines: (time) => [{ x: nowX, y: nowY + 0.4, size: 3, much: 0.24 + 0.10 * Math.sin(1.3 * time) + 0.15 * part, light: LIGHT }],
  };
}
const kind = (make: () => Form) => ({ make, tall: 1, shows: 0 });
export const find: Find = {
  kinds: { "music-box": kind(box), "music-key": kind(key), "music-dancer": kind(dancer), "music-note": kind(note) }, begins,
  sits: (time) => [...notes(-0.05, -0.62, 0.78, 0.6 * time, 0.9), ...boxAt(-0.05, -0.50, 0.76, 0.7 * time, 1.6 * time)],
};
