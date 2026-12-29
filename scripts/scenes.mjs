// What is seen in the pictures of the bench. Places in widths of you, the ground at 0. The view is as large as src/rules/view.ts makes it when a sea begins.
const AREA = 350, X = 100, some = (n) => { const v = Math.sin(127.1 * n + 3.1) * 43758.5; return v - Math.floor(v); };
const groundAt = (x) => 0.9 + 0.35 * Math.sin(0.31 * x) + 0.2 * Math.sin(0.83 * x + 1);
const weedsOf = (from, to, count, seed) => Array.from({ length: count }, (_, i) => { const a = some(i + 17 * seed), b = some(i + 31 * seed), high = 3.0 + 4.6 * a, x = from + ((to - from) * (i + 0.7 * b)) / count; return { x, y: groundAt(x) - 0.2, high, wide: 0.055 * high + 0.1, middle: 0.10 * high * (b - 0.5), tip: 0.34 * high * (a - 0.5), near: i % 5 === 4, seed: b }; });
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
  return { sea: "soda-springs", x: X, y, tall, time: 7, far, stones, bubbles, all };
}

/** You in the air above Soda Springs, in the last light. */
export function leap(shape) {
  const isPhone = shape === "phone", aspect = isPhone ? 390 / 844 : 1.6, tall = Math.sqrt(AREA / aspect), wide = tall * aspect, high = 115, y = high + 0.17 * tall, x = X + (isPhone ? 0.02 : 0.06) * wide;
  const { you, meals } = youAt(x, y + 0.10 * tall, { heading: 0.42, bend: -1.5, beat: 0.6 }), DYE = [1, 0.62, 0.74];
  // The water that came along: a crown where one has shot out, and a tail of drops on the way.
  const from = x - (isPhone ? 0.30 : 0.20) * wide, crown = Array.from({ length: 46 }, (_, i) => { const a = some(i + 0.21), b = some(i + 0.57), side = (a - 0.5) * 2; return [from + 1.7 * side, high + (0.25 + 1.9 * b) * (1 - 0.55 * side * side), 0.05 + 0.13 * some(i + 0.9) ** 2, ...DYE]; });
  const trail = Array.from({ length: 30 }, (_, i) => { const t = (i + some(i + 0.4)) / 30; return [from + (you.x - 0.6 - from) * t + 0.35 * (some(i + 0.1) - 0.5), high + (you.y - 0.3 - high) * Math.sin(1.57 * t) + 0.5 * (some(i + 0.8) - 0.5), 0.04 + 0.10 * some(i + 0.6) ** 2, ...DYE]; });
  const under = [{ kind: "croc", x: X + 0.28 * wide, y: high - 0.16 * tall, width: 1.5, heading: Math.PI - 0.12, roll: -1, sign: "large", juice: "lime", beat: 2 }, ...beans(X - 0.36 * wide, high - 0.13 * tall, SHOAL.slice(0, 5), "lemon", 0.9, "pearl")];
  return { sea: "soda-springs", high, x: X, y, tall, time: 7, drops: [...crown, ...trail], all: [...under, you, ...meals] };
}
