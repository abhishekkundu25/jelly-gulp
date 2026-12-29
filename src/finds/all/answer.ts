import { clamp, ease, smooth } from "../../core.ts";
import { Form, mixed, smooth as soft, type Dye, type Point } from "../../looks/form.ts";
import { quick } from "../../rules/numbers.ts";
import { FEAST, type Find, type Piece, type Play, type Where } from "../find.ts";

/** How still you hang while it sings, and for how long; and how many notes come over to you. */
const SONG = { still: 1.1, listens: 3.2, notes: 5, hears: 11, stays: 80, wide: 2.0 } as const;
const PEARL: Dye = [255, 244, 236], ROSE: Dye = [255, 150, 176], LILAC: Dye = [190, 160, 255], LIGHT = [1.0, 0.84, 0.90] as const;
const NOTES = [[1.0, 0.46, 0.64], [1.0, 0.76, 0.34], [0.52, 0.90, 0.62], [0.46, 0.78, 1.0], [0.76, 0.58, 1.0]] as const;
/** A sea shell that sings: a tube that winds round itself and gets wider and wider, up to its open mouth, rose inside. In it one hears the whole sea. */
function conch(): Form {
  const form = new Form(), TURNS = 2.15, END = -0.55, line = (u: number): readonly [x: number, y: number, thick: number, way: number] => { const w = END - 2 * Math.PI * TURNS * (1 - u), g = Math.exp(-1.45 * TURNS * (1 - u)), r = 0.36 * g; return [-0.10 + r * Math.cos(w), 0.02 + r * Math.sin(w), 0.245 * g, w]; };
  form.skin(110, 22, (u, a): Point => { const [x, y, thick, w] = line(u), rib = 1 + 0.045 * Math.sin(70 * u), t = thick * rib; return [x + t * Math.cos(a) * Math.cos(w), y + t * Math.cos(a) * Math.sin(w), t * Math.sin(a) + 0.10 * (1 - u)]; }, (u) => 0.8 * line(u)[2], (u, a) => ({ dye: mixed(mixed(PEARL, LILAC, 0.75 * soft(0.1, 0.9, 0.5 + 0.5 * Math.sin(35 * u))), ROSE, 0.35 * u * Math.max(0, Math.cos(a))), milk: 0.86, sugar: 0.15 }));
  // Its mouth opens to the right and upwards like a trumpet, with a lip that turns outwards.
  const [mx, my, mt, mw] = line(1), way = mw + Math.PI / 2, c = Math.cos(way), d = Math.sin(way);
  form.skin(22, 36, (u, a): Point => { const r = mt * (0.98 + 0.72 * u ** 2.2), l = 0.27 * u; return [mx + c * l - d * r * Math.cos(a), my + d * l + c * r * Math.cos(a), 0.80 * r * Math.sin(a)]; }, () => 0.1, (u) => ({ dye: mixed(PEARL, ROSE, 0.55 * u), milk: 0.88 }));
  const eX = mx + c * 0.27, eY = my + d * 0.27, inside = (size: number, z: number, dye: Dye): Form => form.skin(12, 30, (u, a): Point => { const r = mt * 1.62 * size * Math.sin(Math.PI * u), n = 0.05 * Math.cos(Math.PI * u); return [eX + c * n - d * r * Math.cos(a) + 0.34 * r * Math.sin(a) * c, eY + d * n + c * r * Math.cos(a) + 0.34 * r * Math.sin(a) * d, z + 0.5 * r * Math.sin(a)]; }, () => 0.05, () => ({ dye, milk: 0.9 }));
  return inside(1, 0.06, [255, 214, 222]), inside(0.80, 0.09, [246, 120, 156]), inside(0.52, 0.12, [168, 60, 120]);
}
const NOTE = { milk: 0.92, sugar: 0.2 } as const;
const note = (): Form => new Form().skin(16, 20, (u, a): Point => { const r = Math.sin(Math.PI * u), x = 0.24 * Math.cos(Math.PI * u), y = 0.17 * r * Math.cos(a); return [0.92 * x - 0.38 * y, 0.38 * x + 0.92 * y, 0.14 * r * Math.sin(a)]; }, () => 0.1, () => NOTE)
  .string((t) => [0.20, 0.06 + 0.84 * t, 0], 0.036, NOTE, 10).string((t) => [0.20 + 0.30 * Math.sin(1.7 * t), 0.90 - 0.42 * t, 0], 0.050, NOTE, 14);

function begins({ truth, side }: Where): Play {
  /** Where the notes come from, and how far they have come to you, 0 to 1. */
  let fromX = truth.view.x + side * (0.5 * truth.view.wide + 1.5), fromY = truth.view.y + 1, comes = 0, part = 0, clock = 0, sung = 99, me = truth.you, x = fromX, y = fromY;
  const ring = (i: number, time: number, r: number): readonly [number, number] => { const a = 0.9 * time + (2 * Math.PI * i) / SONG.notes; return [me.x + r * Math.cos(a), me.y + 0.62 * r * Math.sin(a) + 0.4]; };
  return {
    get x() { return x; }, get y() { return y; }, get part() { return part; }, get isGone() { return clock > SONG.stays; },
    step(dt, truth, events, does, since) {
      const { you, view, songs = [] } = truth, own = quick(you.width);
      me = you, clock += dt, sung += dt;
      for (const event of events) if (event.kind === "song") {
        // From wherever the whale is, over the edge of the picture.
        const way = Math.atan2(event.y - view.y, event.x - view.x), k = Math.min((0.5 * view.wide + 1) / Math.max(0.05, Math.abs(Math.cos(way))), (0.5 * view.tall + 1) / Math.max(0.05, Math.abs(Math.sin(way))));
        sung = 0, comes = 0, fromX = view.x + k * Math.cos(way), fromY = view.y + k * Math.sin(way);
      }
      if (since >= 0) return void (x = you.x, y = you.y - 1.0 * you.width);
      const isStill = Math.hypot(you.vx, you.vy) < SONG.still * own && !you.heldBy, sings = sung < SONG.hears && (songs.length > 0 || sung < 2);
      // The notes float over to whoever is quiet, and wait a little way off for whoever is not.
      comes += ((sings ? (isStill ? 1 : 0.62) : 0) - comes) * ease(dt, sings ? 1.1 : 0.8), part = clamp(part + (sings && isStill && sung > 0.6 ? dt / SONG.listens : -0.4 * dt));
      if (sings && isStill) does.calm(1.5);
      const [ringX, ringY] = ring(0, clock, 1.5 * you.width + 0.6);
      x = fromX + (ringX - fromX) * comes, y = fromY + (ringY - fromY) * comes;
    },
    pieces(time, since): Piece[] {
      const all: Piece[] = [], w = me.width, fades = since < 0 ? smooth(0.03, 0.2, comes) : smooth(FEAST, FEAST - 0.5, since);
      if (fades > 0.02) for (let i = 0; i < SONG.notes; i++) {
        const late = clamp(comes * 1.35 - 0.09 * i), [rx, ry] = ring(i, since < 0 ? clock : clock + 2 * since, since < 0 ? 1.5 * w + 0.6 : 1.7 * w + 0.7), k = since < 0 ? late : 1, wave = (1 - k) * 0.6 * Math.sin(4 * clock + 1.3 * i);
        all.push({ kind: "song-note", x: fromX + (rx - fromX) * k, y: fromY + (ry - fromY) * k + wave, width: (0.85 + 0.30 * part + (since < 0 ? 0 : 0.25)) * fades, pitch: 0.22 * Math.sin(3 * time + i), isFirm: true, dye: NOTES[i]!, isBefore: true });
      }
      // The answer lies in a shell that has come up out of the song.
      if (since >= 0) all.push({ kind: "song-conch", x: me.x + 0.15 * w, y: me.y - 1.05 * w - 0.5 + 0.10 * Math.sin(3 * since), width: SONG.wide * smooth(0, 0.45, since) * fades * (1 + 0.05 * Math.sin(12 * since)), pitch: 0.16 * Math.sin(3 * since), isFirm: true, isBefore: true });
      return all;
    },
    shines: (time) => (comes > 0.05 ? [{ x, y, size: 3.6, much: (0.22 + 0.05 * Math.sin(3 * time) + 0.2 * part) * comes, light: LIGHT }] : []),
  };
}
const kind = (make: () => Form, tall = 1) => ({ make, tall, shows: 0 });
export const find: Find = {
  kinds: { "song-conch": kind(conch), "song-note": kind(note) }, begins,
  sits: (time) => [...[0, 1, 2].map((i): Piece => { const t = (0.35 * time + i / 3) % 1; return { kind: "song-note", x: 0.34 + 0.24 * t + 0.05 * Math.sin(6 * t), y: -0.12 + 0.62 * t, width: 0.34 * Math.sin(Math.PI * t) ** 0.6 + 1e-3, pitch: 0.2 * Math.sin(5 * t + i), isFirm: true, dye: NOTES[(i + 1) % 5]! }; }), { kind: "song-conch", x: -0.04, y: -0.10, width: 0.98 * (1 + 0.015 * Math.sin(5 * time)), pitch: 0.05 * Math.sin(1.2 * time), isFirm: true }],
};
