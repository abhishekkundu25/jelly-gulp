import { Form, type Point } from "../form.ts";
import type { Kind } from "../shapes.ts";
import { SOLIDS } from "../../seas/solids.ts";
import { board, DROPS, post } from "./baked.ts";
import { glows, WHITE } from "./lathe.ts";

/** A room of the wreck: just what is solid of it is drawn (src/seas/solids.ts), decks of iced gingerbread and ends of candy cane with windows in them, and a lamp under each deck. Its back is not here, that is far away and only a shape. */
function cabin(): Form {
  const form = new Form();
  for (const { from, to, y, half } of SOLIDS["cabin"]!) if (to - from < 0.1) post(form, 0.5 * (from + to), y - half, y + half, 0.024);
  for (const { from, to, y, half } of SOLIDS["cabin"]!) if (to - from > 0.1) board(form, y, from, to, half, true, 0.05);
  // Sills of icing where a window begins and ends.
  for (const x of [-0.97, 0.97]) for (const y of [0.10, 0.36, 0.60, 0.86]) form.string((t): Point => [x + 0.055 * (2 * t - 1), y, 0.09], 0.015, WHITE, 6);
  for (const [x, y] of [[-0.62, 0.455], [0.62, 0.455], [0.52, 0.955]] as const) form.string((t): Point => [x, y - 0.075 * t, 0.05], 0.006, WHITE, 5), glows(form, [x, y - 0.10, 0.06], [0.028, 0.031, 0.028], [255, 128, 52]);
  for (const [i, x] of [-0.80, -0.55, 0.22, 0.48, 0.80].entries()) form.ball([x, 1.022, 0.04], [0.026, 0.028, 0.024], { dye: DROPS[i % 4]!, milk: 0.45, sugar: 0.9 }, 7, 10);
  return form;
}
export const kind: Kind = { make: cabin, tall: 1, shows: 0 };
