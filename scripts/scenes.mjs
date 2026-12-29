// What is seen in the pictures of the bench. Places in widths of you, the ground at 0. The view is as large as src/rules/view.ts makes it when a sea begins.
const AREA = 215, X = 100, some = (n) => { const v = Math.sin(127.1 * n + 3.1) * 43758.5; return v - Math.floor(v); };
const groundAt = (x) => 0.9 + 0.35 * Math.sin(0.31 * x) + 0.2 * Math.sin(0.83 * x + 1);
const weedsOf = (from, to, count, seed) => Array.from({ length: count }, (_, i) => { const a = some(i + 17 * seed), b = some(i + 31 * seed), high = 3.0 + 4.6 * a, x = from + ((to - from) * (i + 0.7 * b)) / count; return { x, y: groundAt(x) - 0.2, high, wide: 0.055 * high + 0.1, middle: 0.10 * high * (b - 0.5), tip: 0.34 * high * (a - 0.5), near: i % 5 === 4, seed: b }; });
export const weedsAt = weedsOf;
const beans = (x, y, places, juice, size = 1, kind = "bean") => places.map(([a, b], i) => ({ kind, x: x + a * size, y: y + b * size, width: size * (0.46 + 0.05 * (i % 3)), sign: "food", juice, beat: 1.7 * i, seed: (0.37 * i) % 1, heading: 0.14 * Math.sin(2 * i) }));
const SHOAL = [[0, 0], [1.15, 0.55], [1.35, -0.62], [2.45, 0.05], [-1.05, 0.72], [0.35, 1.25], [-0.95, -0.60]];
/** You with three meals in your belly, which are drawn into the sea behind you. */
const youAt = (x, y, more = {}) => { const you = { kind: "you", heart: [1.25, 0.27, 0.12], x, y, width: 1, heading: 0.10, beat: 2.1, bend: 0.8, ...more }, w = you.width, meal = (dx, dy, more) => ({ kind: "bean", seed: 2.3, bend: 0.5, x: x + dx * w, y: y + dy * w, ...more, gold: 0.6, width: more.width * w }); return { you, meals: [meal(0.27, -0.24, { width: 0.13, juice: "orange", heading: -0.6, beat: 2 }), meal(0.03, -0.10, { width: 0.13, juice: "raspberry", heading: 1.2, beat: 1 }), meal(0.20, 0.02, { width: 0.10, juice: "lime", heading: 2.4, beat: 3 })] }; };

export function still(shape) {
  const isPhone = shape === "phone", aspect = isPhone ? 390 / 844 : 1.6, tall = Math.sqrt(AREA / aspect), wide = tall * aspect, y = 0.34 * tall, at = (a, b) => ({ x: X + 0.5 * a * wide, y: y + 0.5 * b * tall });
  const { you, meals } = youAt(...Object.values(at(-0.14, isPhone ? -0.06 : -0.02)));
  const far = [
    { kind: "whale", ...at(isPhone ? 0.10 : 0.20, isPhone ? 0.56 : 0.44), width: isPhone ? 6.4 : 8.2, heading: Math.PI - 0.05, roll: -1, far: 0.62, sign: "large", juice: "vanilla", beat: 0.4 },
  ];
  const weeds = [...weedsOf(X - 0.53 * wide, X - 0.36 * wide, isPhone ? 4 : 7, 5), ...weedsOf(X + 0.27 * wide, X + 0.50 * wide, isPhone ? 5 : 10, 3)], stones = [
    { kind: "candy", x: X - (isPhone ? 0.28 : 0.33) * wide, y: 0.75, width: 2.9, seed: -1 }, { kind: "candy", x: X + (isPhone ? 0.45 : 0.24) * wide, y: 0.80, width: 2.0, seed: -1 },
  ];
  const all = [
    { kind: "shark", ...at(isPhone ? 0.30 : 0.56, isPhone ? 0.22 : 0.10), width: 2.1, heading: Math.PI + 0.08, roll: -1, sign: "large", juice: "currant", beat: 2.6, bend: -0.6 },
    { kind: "gummy", ...at(-0.52, isPhone ? 0.16 : 0.30), width: 1.0, sign: "even", juice: "lime", beat: 1.2 },
    { kind: "gummy", ...at(isPhone ? 0.52 : 0.16, isPhone ? -0.20 : -0.26), width: 0.72, sign: "food", juice: "raspberry", beat: 4.0, heading: 0.15 },
    { kind: "shrimp", ...at(isPhone ? 0.30 : 0.10, isPhone ? -0.36 : 0.32), width: 0.7, sign: "food", juice: "orange", beat: 1, heading: 0.2 },
    ...beans(...Object.values(at(isPhone ? -0.45 : -0.60, isPhone ? -0.32 : -0.40)), SHOAL, "lemon"),
    you, ...meals,
  ];
  return { x: X, y, tall, time: 7, far, stones, weeds, all };
}

/** Each of them from near by. */
export function close() {
  const { you, meals } = youAt(X - 2.4, 7.0, { heading: 0, width: 1.6 }), of = (kind, x, y, width, more = {}) => ({ kind, x: X + x, y: 6 + y, width, ...more });
  return { x: X, y: 6, tall: 5, time: 7, all: [
    you, ...meals, of("bean", 0.6, 1.5, 0.8, { sign: "food", juice: "lemon" }), of("bean", 0.55, 0.4, 0.8, { sign: "food", juice: "raspberry" }), of("shrimp", 2.6, 1.0, 1.1, { sign: "food", juice: "orange" }),
    of("gummy", -2.7, -1.3, 1.1, { sign: "food", juice: "raspberry" }), of("gummy", -0.5, -1.3, 1.1, { sign: "even", juice: "lime" }), of("shark", 2.1, -1.2, 1.3, { sign: "large", juice: "currant", heading: Math.PI, roll: -1 }),
  ] };
}
/** One of them beside you, as large as they are in the game: `kind:width:sign:juice`, and how high the picture is. */
export function beside(shape, one = "carp:3.6:large:orange", tall = 9, at = {}) {
  const [kind, width = "3.6", sign = "large", juice = "orange"] = one.split(":"), { you, meals } = youAt(X - 0.42 * tall, 6.4, { width: 2.0, ...at.you });
  return { x: X, y: 7, tall, time: at.time ?? 7, sea: at.sea ?? "tide-pool", all: [{ kind, x: X + 0.30 * tall, y: 7.4, width: Number(width), sign, juice, beat: 1.2, bend: 0.3, ...at.one }, you, ...meals] };
}
/** The eel and the giant, from near by. */
export function long() {
  const of = (kind, x, y, width, more = {}) => ({ kind, x: X + x, y: 7 + y, width, ...more });
  return { x: X, y: 7, tall: 5, time: 7, all: [of("whale", 1.0, 0.7, 2.6, { sign: "large", juice: "sky", beat: 0.4 }), of("eel", -1.9, -1.0, 0.44, { sign: "food", juice: "raspberry", beat: 1 }), of("eel", 1.9, -1.05, 0.44, { sign: "large", juice: "sky", beat: 3 }), of("eel", -1.9, -1.9, 0.44, { sign: "even", juice: "lime", beat: 2 }), of("eel", 1.9, -1.9, 0.44, { sign: "sock", juice: "grape", beat: 5 })] };
}

/** Everybody of Soda Springs, from near by. */
export function sodaNear() {
  const of = (kind, x, y, width, more = {}) => ({ kind, x: X + x, y: 7 + y, width, ...more });
  return { sea: "soda-springs", x: X, y: 7, tall: 6, time: 7, all: [
    of("lochie", 0.4, 1.75, 1.05, { sign: "large", juice: "raspberry", beat: 0.4 }), of("croc", 2.0, -0.35, 0.72, { sign: "large", juice: "lime", beat: 1 }), of("croc", -2.7, -2.4, 0.5, { sign: "food", juice: "lime", beat: 2 }),
    of("pearl", -4.1, 0.2, 0.9, { sign: "food", juice: "sky" }), of("ring", -2.6, 0.1, 1.1, { sign: "food", juice: "orange" }), of("bottle", -0.9, -0.9, 0.95, { sign: "food", juice: "grape" }), of("parasol", 1.0, -2.1, 1.1, { sign: "food", juice: "raspberry" }), of("star", 3.3, -2.0, 1.2, { sign: "food", juice: "lemon" }),
    of("ring", -4.0, -1.5, 0.8, { sign: "even", juice: "lime" }),
  ] };
}

/** The second still: Soda Springs with everybody who lives there, over a ring of springs. */
export function soda(shape) {
  const isPhone = shape === "phone", aspect = isPhone ? 390 / 844 : 1.6, tall = Math.sqrt(AREA / aspect), wide = tall * aspect, y = 0.34 * tall, at = (a, b) => ({ x: X + 0.5 * a * wide, y: y + 0.5 * b * tall });
  const { you, meals } = youAt(...Object.values(at(-0.10, isPhone ? -0.04 : 0.02)));
  const spring = X + (isPhone ? 0.02 : 0.10) * wide, bubbles = Array.from({ length: isPhone ? 90 : 120 }, (_, i) => { const a = some(i + 0.3), b = some(i + 0.7), up = 0.98 * tall * (i / (isPhone ? 90 : 120)) ** 0.8; return [spring + (0.32 + 0.06 * up) * (a - 0.5) * 2, 0.8 + up, 0.05 + 0.22 * b ** 2.5]; });
  const far = [{ kind: "lochie", ...at(isPhone ? 0.0 : -0.10, isPhone ? 0.58 : 0.46), width: isPhone ? 4.6 : 5.6, heading: 0.02, roll: 1, far: 0.58, sign: "large", juice: "raspberry", beat: 0.4 }];
  const stones = [-1.5, -0.75, 0.8, 1.6].map((x, i) => ({ kind: "candy", x: spring + x, y: groundAt(spring + x) - 0.25, width: [1.5, 1.1, 1.2, 1.6][i], heading: -0.26 * x, seed: -1 })).concat([{ kind: "candy", x: X - 0.42 * wide, y: 0.75, width: 3.2, heading: 0.05, seed: -1 }, { kind: "candy", x: X + 0.44 * wide, y: 0.6, width: 2.6, heading: -0.06, seed: -1 }]);
  const all = [
    { kind: "croc", ...at(isPhone ? 0.30 : 0.60, isPhone ? 0.20 : 0.10), width: isPhone ? 1.5 : 1.7, heading: Math.PI + 0.05, roll: -1, sign: "large", juice: "lime", beat: 2.6, bend: -0.5 },
    { kind: "bottle", ...at(isPhone ? 0.55 : 0.34, isPhone ? -0.18 : -0.36), width: 0.80, sign: "food", juice: "orange", beat: 4.0, heading: 0.12 },
    { kind: "parasol", ...at(isPhone ? -0.60 : 0.22, isPhone ? 0.20 : 0.34), width: 0.92, sign: "food", juice: "raspberry", beat: 1, heading: 0.9 },
    { kind: "star", ...at(isPhone ? 0.40 : -0.72, isPhone ? -0.42 : 0.16), width: 0.95, sign: "food", juice: "lemon", heading: 0.3 },
    { kind: "ring", ...at(isPhone ? -0.66 : -0.42, isPhone ? -0.10 : 0.34), width: 0.78, sign: "food", juice: "lime", heading: 0.1 }, { kind: "ring", ...at(isPhone ? -0.40 : -0.32, isPhone ? 0.02 : 0.20), width: 0.70, sign: "food", juice: "grape", heading: -0.2 },
    { kind: "bottle", ...at(isPhone ? 0.5 : 0.84, isPhone ? 0.42 : -0.34), width: 1.02, sign: "even", juice: "grape", beat: 2, heading: Math.PI, roll: -1 },
    ...beans(...Object.values(at(isPhone ? -0.50 : -0.62, isPhone ? -0.34 : -0.30)), SHOAL, "sky", 1, "pearl"), you, ...meals,
  ];
  return { sea: "soda-springs", x: X, y, tall, time: 7, far, stones, bubbles, juice: juiceOf([0.12, 1], [0.04, 0.02], -0.10), all };
}

/** Juice as it lies in you: `up` is where above is for it. */
const juiceOf = (up, waves, level) => ({ slosh: [...up.map((v) => v / Math.hypot(...up)), ...waves], level, blobs: [0.30, -0.10, 0.34, 0.9, -0.05, 0.05, 0.30, 0.8, 0.45, 0.10, 0.22, 0.8, ...Array(3).fill([0, 0, 1, 0]).flat()], dyes: [1, 0.10, 0.22, 0.2, 0.32, 0.12, 1, 0.2, 1, 0.75, 0.05, 0.6, ...Array(12).fill(0)] });

/** You in the air above Soda Springs, in the last light. */
export function leap(shape) {
  const isPhone = shape === "phone", aspect = isPhone ? 390 / 844 : 1.6, tall = isPhone ? 15.5 : 8.6, wide = tall * aspect, high = 115, y = high + (isPhone ? 0.20 : 0.24) * tall, W = 1.55;
  const { you } = youAt(X + (isPhone ? 0.10 : 0.09) * wide, y + (isPhone ? 0.03 : 0.10) * tall, { heading: 0.46, bend: -0.9, beat: 0.5, width: W }), SODA = [[1, 0.42, 0.62], [1, 0.62, 0.40], [1, 0.82, 0.45], [0.86, 0.55, 1]];
  const from = X - (isPhone ? 0.26 : 0.24) * wide, tailX = you.x - 1.05 * W * Math.cos(0.5), tailY = you.y - 1.05 * W * Math.sin(0.5), clouds = [], drops = [];
  const spot = (x, y, size, much, i) => clouds.push([x, y, size, ...SODA[i % 4], much]);
  // A crown where one has shot out: a ring of jets that lean outwards and end in drops.
  for (let i = 0; i < 11; i++) {
    const side = (i - 5) / 5, tallest = (1.25 - 0.55 * side * side) * (0.75 + 0.5 * some(i + 0.2));
    for (let k = 0; k < 9; k++) { const t = k / 8; spot(from + 1.15 * side + 0.95 * side * t * t, high - 0.12 + tallest * t, 0.42 * (1 - 0.62 * t), 0.62, i + (k >> 2)); }
    spot(from + 2.30 * side, high + tallest * 1.18 + 0.1 * some(i), 0.20 + 0.10 * some(i + 0.7), 0.85, i);
  }
  // The rope of soda that still hangs on you, thinner in its middle and torn into drops.
  for (let k = 0; k < 34; k++) { const t = k / 33, gap = 0.5 + 0.5 * Math.sin(19 * t + 1), x = from + (tailX - from) * t, y = high + 0.4 + (tailY - high - 0.4) * Math.sin(1.45 * t) / Math.sin(1.45); spot(x, y, (0.40 - 0.24 * Math.sin(3.14 * t)) * (0.55 + 0.6 * gap), 0.40 + 0.5 * gap, k >> 2); }
  // And drops that fly off your fins and your back: some large ones, and a spray of fine ones.
  for (let i = 0; i < 15; i++) { const a = some(i + 0.31), way = 2.0 + 3.2 * a, far = W * (0.95 + 0.9 * some(i + 0.77)); spot(you.x - 0.2 + far * Math.cos(way), you.y + 0.8 * far * Math.sin(way), 0.17 + 0.15 * some(i + 0.13), 0.95, i); }
  for (let i = 0; i < 40; i++) { const way = 1.9 + 3.4 * some(i + 0.21), far = W * (0.8 + 1.4 * some(i + 0.57)); drops.push([you.x - 0.25 + far * Math.cos(way), you.y + 0.75 * far * Math.sin(way), 0.018 + 0.045 * some(i + 0.9) ** 2, 1, 0.72, 0.66]); }
  // Below it the water is still open where one came out.
  for (let i = 0; i < 9; i++) { const side = (i - 4) / 4; spot(from + 1.0 * side, high - 0.30 - 0.42 * (1 - side * side), 0.55, 0.40, i); }
  const under = [{ kind: "croc", x: X + 0.27 * wide, y: high - 0.19 * tall, width: 0.95, heading: Math.PI - 0.12, roll: -1, sign: "large", juice: "lime", beat: 2 }, ...beans(X - 0.40 * wide, high - 0.17 * tall, SHOAL.slice(0, 4), "lemon", 0.62, "pearl")];
  return { sea: "soda-springs", high, x: X, y, tall, time: 7, drift: 540, clouds, drops, juice: juiceOf([-0.55, 0.8], [0.13, -0.07], 0.02), all: [...under, you] };
}

/** All that you become, one line for each great form, and the last one beside the hunter whose colour lies nearest to it. */
export function forms(shape, flat = false, grown = 1) {
  const all = Array.from({ length: 13 }, (_, i) => { const row = i < 4 ? 0 : i < 7 ? 1 : i < 10 ? 2 : 3, k = i - [0, 4, 7, 10][row]; return { kind: "you", self: { form: i, grown, part: 0 }, x: X - [15.5, 13.6, 13.4, 11.6][row] + [8.2, 12.6, 13.2, 14.6][row] * k, y: 25.6 - [0, 5.6, 12.0, 18.6][row], width: [1.6, 1.9, 2.2, 2.0][row], beat: 1 + i, heart: [1.25, 0.27, 0.12] }; });
  return { x: X, y: 17, tall: 28, high: 300, time: 7, ...(flat ? { all: [], far: all.map(({ heart, ...one }) => ({ ...one, far: 0 })) } : { all }) };
}
export const formsFlat = (shape) => forms(shape, true);
export const formsYoung = (shape) => forms(shape, false, 0);
/** The first step beside itself at the size at which one plays, and the king beside a corsair. */
export const formsBeside = () => ({ x: X, y: 20, tall: 14.3, high: 300, time: 7, all: [
  ...[[0, 1, -8.6, 24], [1, 0, -3.8, 24], [1, 1, 2.2, 24]].map(([form, grown, x, y], i) => ({ kind: "you", self: { form, grown, part: 0 }, x: X + x, y, width: 1.3, beat: 1 + i, heart: [1.25, 0.27, 0.12] })),
  { kind: "you", self: { form: 12, grown: 1, part: 0 }, x: X - 2.4, y: 17.4, width: 2.2, beat: 2, heart: [1.25, 0.27, 0.12] }, { kind: "corsair", x: X + 6.2, y: 17.2, width: 2.4, beat: 1, sign: "large", juice: "grape" }] });
/** The giants of the last levels, all in the scale in which they are the great fish, beside you as a level begins and as it ends. */
export function giants() {
  const of = (kind, x, y, width, more = {}) => ({ kind, x: X + x, y: 60 + y, width, sign: "none", juice: "sky", ...more }), left = { heading: Math.PI, roll: -1 };
  return { sea: "deep", x: X, y: 60, tall: 27, time: 7, high: 115, all: [
    of("blue", -11.5, 10, 3.0, { juice: "sky", beat: 0.4, sign: "large" }), of("serpent", -13.5, 2.5, 3.6, { juice: "currant", beat: 1, sign: "large" }), of("squid", 13.5, 9.5, 3.6, { juice: "sky", beat: 1, sign: "large" }), of("kraken", 9.0, -4.0, 5.0, { juice: "currant", beat: 2, sign: "sock" }),
    of("ship", -1.4, 10.4, 0.8, { juice: "orange", sign: "food" }), of("submarine", -1.2, 6.6, 1.2, { juice: "lemon", sign: "food" }), of("calf", -14, -4.5, 0.9, { juice: "sky", beat: 2, sign: "food" }), of("calf", -10.8, -5.8, 0.8, { juice: "sky", beat: 3, sign: "food" }), of("squid", -16, -9.5, 1.3, { juice: "sky", beat: 3 }),
    of("you", -5.4, -8.5, 1.0, { heart: [1.25, 0.27, 0.12], beat: 1 }), of("you", -1.2, -8.5, 2.1, { heart: [1.25, 0.27, 0.12], beat: 2 }),
  ] };
}
/** One of the giants large, over some time of its beat: `kind`, its width, its sign, and in which light. */
export const giantNear = (_, kind = "blue", tall = 6, sign = "large", beat = 1, juice = "sky", y = 60, off = 0, up = 0) => ({ sea: "deep", x: X + off, y: y + up, tall, time: 7 + beat, high: 115, all: [{ kind, x: X, y, width: 1, sign, juice, beat }] });
/** The great fish of the first eight levels as they come back later: ordinary ones above, and food below. */
export function later(shape) {
  const kinds = [["puffer", "lemon"], ["carp", "orange"], ["seahorse", "raspberry"], ["turtle", "lime"], ["narwhal", "sky"], ["manta", "grape"], ["sunfish", "orange"], ["silver", "sky"]], { you, meals } = youAt(X, 3.6, { width: 1.0 });
  const one = ([kind, juice], i, y, width, sign) => ({ kind, juice, x: X - 7.7 + 2.2 * i, y: y + (i % 2 ? 0.55 : -0.55), width, sign, beat: 0.9 * i, bend: 0.2, ...(kind === "seahorse" && { heading: 1.36 }) });
  return { x: X, y: 6.5, tall: 11, time: 7, sea: "tide-pool", all: [...kinds.map((kind, i) => one(kind, i, 9.4, 1.2, "even")), ...kinds.map((kind, i) => one(kind, i, 6.0, 0.8, "food")), you, ...meals] };
}
/** Who is new in levels 4 to 7: as hunters above, and later as food. */
export function newcomers() {
  const first = [["newt", "raspberry"], ["seal", "sky"], ["octopus", "orange"], ["sailfish", "sky"], ["snowfin", "sky"], ["coin", "orange"]], great = [["pike", "lime"], ["frostback", "sky"], ["moray", "orange"], ["hammerhead", "sky"]], { you, meals } = youAt(X - 0.4, 2.6, { width: 1.0 });
  return { x: X, y: 7.6, tall: 14, time: 7, sea: "tide-pool", all: [...great.map(([kind, juice], i) => ({ kind, juice, x: X - 6.4 + 7.6 * (i % 2) + (i > 1 ? 2.6 : 0), y: i > 1 ? 10.0 : 12.8, width: 2.0, sign: "large", beat: i, bend: 0.1 })), ...first.slice(0, 4).map(([kind, juice], i) => ({ kind, juice, x: X - 7.2 + 5.0 * i, y: 7.2, width: 1.1, sign: "large", beat: i, bend: 0.1 })), ...[...first, ...great].map(([kind, juice], i) => ({ kind, juice, x: X - 9.0 + 2.0 * i, y: 4.7 + (i % 2 ? 0.45 : -0.45), width: ["snowfin", "coin"].includes(kind) ? 0.55 : 0.7, sign: "food", beat: i, bend: 0.1 })), you, ...meals] };
}
