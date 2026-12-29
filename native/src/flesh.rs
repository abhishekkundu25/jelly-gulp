//! The flesh of a creature: slices from its nose to the end of its body, five by five nodes each, with sixteen cells between two of
//! them. Its spine is led by src/body/body.ts and swims as it always did. Here only the core of the flesh holds on to it, and all
//! around that lags, swings, is pressed in and springs back. What the picture gets is how far the flesh is from where the spine alone
//! would have it: nothing at rest.
//!
//! All places are in units of the sea, beside a place near you that TypeScript chooses, so that numbers stay small.

use crate::cells::{PER, ROW, Stiffness, full, sweep};
use crate::lane::V;

/// Eight that are seen, and one on which a kind is measured.
pub const BODIES: usize = 9;
pub const SLICES: usize = 12;
const NODES: usize = PER * SLICES;
const ALL: usize = NODES * BODIES;
/// The grid on which the picture has the skin: stations along a body and places around it (src/body/skin.ts).
const ALONG: usize = 32;
const AROUND: usize = 12;
const PAIRS: usize = 16;

/// Where the spine has a slice: its middle, and the way from one node to the next to its side and to its back.
#[repr(C)]
#[derive(Clone, Copy)]
struct Pose {
    at: V,
    side: V,
    back: V,
}

#[repr(C)]
#[derive(Clone, Copy)]
struct Body {
    stiffness: Stiffness,
    /// How hard the core holds on to the spine, and how much of its own swing that takes.
    holds: f32,
    damps: f32,
    /// How wide it is, for limits.
    width: f32,
    /// 1 while it is in use, and 2 in its first step.
    is_on: u32,
    /// What pushes all of it, for each second.
    flow: [f32; 3],
    /// How much heavier the flesh is than its spine: so many times it feels each jolt of that.
    heavy: f32,
    /// Rest sizes of each slab: along, to the side and up.
    size: [[f32; 3]; SLICES],
    /// From nose to tail, where the slices end, 0 to 1.
    ends: f32,
    /// How much of the flesh one sees, and how far it may ever stand off, in widths.
    shows: f32,
    limit: f32,
    unused: f32,
}

/// Something that pushes the flesh for a moment: around a slice, all of it one way, and away from its middle.
#[repr(C)]
#[derive(Clone, Copy)]
struct Kick {
    body: u32,
    slice: f32,
    wide: f32,
    out: f32,
    way: [f32; 4],
}

static mut X: [V; ALL] = [V::ZERO; ALL];
static mut PREV: [V; ALL] = [V::ZERO; ALL];
static mut SPEED: [V; ALL] = [V::ZERO; ALL];
static mut CREEP: [[V; 32]; SLICES * BODIES] = [[V::ZERO; 32]; SLICES * BODIES];
/// Where the flesh lies by itself on a straight spine, beside its place: its cells do not fit together quite, since a body gets thinner to its ends.
static mut STILL: [V; ALL] = [V::ZERO; ALL];
static mut FROM: [Pose; SLICES * BODIES] = [Pose { at: V::ZERO, side: V::ZERO, back: V::ZERO }; SLICES * BODIES];
static mut TO: [Pose; SLICES * BODIES] = [Pose { at: V::ZERO, side: V::ZERO, back: V::ZERO }; SLICES * BODIES];
static mut BODY: [Body; BODIES] = unsafe { core::mem::zeroed() };
static mut PAIR: [[u32; 4]; PAIRS] = [[0; 4]; PAIRS];
/// How fast each slice of the spine went, and how it is flung about, smoothly.
static mut GOES: [V; SLICES * BODIES] = [V::ZERO; SLICES * BODIES];
static mut FLUNG: [V; SLICES * BODIES] = [V::ZERO; SLICES * BODIES];
static mut KICK: Kick = unsafe { core::mem::zeroed() };
/// For the picture: how far each place of the skin is from where the spine has it, and before them the middle of each station.
/// How the picture had it last.
static mut LAST: [[[V; AROUND + 1]; SLICES]; BODIES] = [[[V::ZERO; AROUND + 1]; SLICES]; BODIES];
static mut SOFT: [[[V; AROUND + 4]; SLICES]; BODIES] = [[[V::ZERO; AROUND + 4]; SLICES]; BODIES];
static mut OUT: [[V; ALONG * (AROUND + 1)]; BODIES] = [[V::ZERO; ALONG * (AROUND + 1)]; BODIES];
/// How hard two have pressed on each other in the last run.
static mut PRESSED: [f32; PAIRS] = [0.0; PAIRS];

/// Addresses of the lists, for src/body/flesh.ts.
#[unsafe(no_mangle)]
pub extern "C" fn flesh_address(of: u32) -> usize {
    unsafe {
        match of {
            0 => X.as_ptr() as usize,
            1 => SPEED.as_ptr() as usize,
            2 => STILL.as_ptr() as usize,
            3 => TO.as_ptr() as usize,
            4 => BODY.as_ptr() as usize,
            5 => PAIR.as_ptr() as usize,
            6 => &raw const KICK as usize,
            7 => OUT.as_ptr() as usize,
            _ => PRESSED.as_ptr() as usize,
        }
    }
}

const XYZ: V = V(core::arch::wasm32::f32x4(1.0, 1.0, 1.0, 0.0));
const fn off(n: usize) -> f32 {
    n as f32 - 2.0
}

impl Pose {
    #[inline(always)]
    fn node(&self, j: usize, k: usize) -> V {
        self.at + self.side * off(j) + self.back * off(k)
    }
    #[inline(always)]
    fn between(a: &Pose, b: &Pose, part: f32) -> Pose {
        let mix = |a: V, b: V| a + (b - a) * part;
        Pose { at: mix(a.at, b.at), side: mix(a.side, b.side), back: mix(a.back, b.back) }
    }
}

/// How firmly a node holds on to the spine: the core does, a little above the middle, and what is far out hangs free.
const HOLD: [f32; PER] = {
    let mut hold = [0.0; PER];
    let mut n = 0;
    while n < PER {
        let (j, k) = (n % ROW, n / ROW);
        let (a, b) = (if j < 2 { 2 - j } else { j - 2 }, if k < 2 { 2 - k } else { k - 2 });
        hold[n] = match (a, b) {
            (0, 0) => 1.0,
            (0, 1) | (1, 0) => 0.03,
            (1, 1) => 0.004,
            _ => 0.0,
        };
        // The belly is the softest.
        if k < 2 {
            hold[n] *= 0.55;
        }
        n += 1;
    }
    hold
};

/// In so many seconds a jolt gets through to the flesh, and the picture follows that: jelly swings, it does not snap.
const JOLT: f32 = 0.045;
const FOLLOWS: f32 = 0.030;
/// Widths a second.
const FASTEST: [f32; 2] = [1.9, 1.45];

/// How much of a jolt a node feels beside what its spine does: what lies far out more, and the belly most.
const HEAVY: [f32; PER] = {
    let mut heavy = [0.0; PER];
    let mut n = 0;
    while n < PER {
        let (j, k) = (n % ROW, n / ROW);
        let (a, b) = (if j < 2 { 2 - j } else { j - 2 }, if k < 2 { 2 - k } else { k - 2 });
        let far = if a > b { a } else { b };
        heavy[n] = [0.15, 0.6, 1.0][far] * [1.35, 1.2, 1.0, 0.85, 0.75][k];
        n += 1;
    }
    heavy
};

/// One over the mass of each node, from the jelly in the cells around it.
unsafe fn weigh(b: usize) {
    unsafe {
        let size = &BODY[b].size;
        for i in 0..SLICES {
            let room = |s: usize| size[s][0] * size[s][1] * size[s][2] / 8.0;
            let slab = if i > 0 { room(i - 1) } else { 0.0 } + if i + 1 < SLICES { room(i) } else { 0.0 };
            for k in 0..ROW {
                for j in 0..ROW {
                    let mut part = 0.0;
                    for (a, b) in [(0, 0), (1, 0), (0, 1), (1, 1)] {
                        if j >= a && k >= b && j - a < 4 && k - b < 4 {
                            part += full(j - a, k - b);
                        }
                    }
                    let n = NODES * b + PER * i + ROW * k + j;
                    X[n] = X[n] * XYZ + V::new(0.0, 0.0, 0.0, 1.0 / (slab * part));
                }
            }
        }
    }
}

/// Puts a body where its spine is, at rest. With `finds` it first finds out how its flesh lies by itself.
#[unsafe(no_mangle)]
pub extern "C" fn flesh_lay(b: usize, finds: u32) {
    unsafe {
        let base = NODES * b;
        FROM[SLICES * b..SLICES * (b + 1)].copy_from_slice(&TO[SLICES * b..SLICES * (b + 1)]);
        let goal = |i: usize| TO[SLICES * b + i / PER].node(i % PER % ROW, i % PER / ROW);
        for i in 0..NODES {
            X[base + i] = goal(i) + if finds == 0 { turned(b, i) } else { V::ZERO };
            SPEED[base + i] = V::ZERO;
        }
        GOES[SLICES * b..SLICES * (b + 1)].fill(V::ZERO);
        FLUNG[SLICES * b..SLICES * (b + 1)].fill(V::ZERO);
        SOFT[b] = [[V::ZERO; AROUND + 4]; SLICES];
        LAST[b] = [[V::ZERO; AROUND + 1]; SLICES];
        CREEP[SLICES * b..SLICES * (b + 1)].fill([V::ZERO; 32]);
        weigh(b);
        if BODY[b].is_on != 0 {
            BODY[b].is_on = 2;
        }
        if finds == 0 {
            return;
        }
        // With the very forces of a run, but in honey.
        let dt = 1.0 / 480.0;
        let own = &BODY[b];
        for step in 0..700 {
            for i in 0..NODES {
                let n = base + i;
                let firm = if i / PER < 3 { 1.6 } else { 1.0 };
                PREV[n] = X[n];
                SPEED[n] = SPEED[n] * 0.985 + (goal(i) - X[n]) * XYZ * ((own.holds * HOLD[i % PER] * firm).min(0.25 / (dt * dt)) * dt);
                X[n] += SPEED[n] * dt;
            }
            for s in 0..SLICES - 1 {
                let s = if step & 1 == 0 { s } else { SLICES - 2 - s };
                for q in 0..4 {
                    sweep(base + PER * s, own.size[s], q, X.as_mut_ptr(), PREV.as_ptr(), CREEP[SLICES * b + s].as_mut_ptr(), &own.stiffness, dt);
                }
            }
            for n in base..base + NODES {
                SPEED[n] = (X[n] - PREV[n]) * XYZ * (1.0 / dt);
            }
        }
        // As parts of the way from node to node, so that it holds for any size.
        for i in 0..NODES {
            let p = &TO[SLICES * b + i / PER];
            let d = (X[base + i] - goal(i)) * XYZ;
            let ahead = ahead(p);
            SPEED[base + i] = V::ZERO;
            STILL[base + i] = V::new(d.dot(p.side) / p.side.dot(p.side), d.dot(p.back) / p.back.dot(p.back), d.dot(ahead) / BODY[b].width, 0.0);
        }
        CREEP[SLICES * b..SLICES * (b + 1)].fill([V::ZERO; 32]);
    }
}

#[inline(always)]
fn cross(a: V, b: V) -> V {
    V::new(a.y() * b.z() - a.z() * b.y(), a.z() * b.x() - a.x() * b.z(), a.x() * b.y() - a.y() * b.x(), 0.0)
}
#[inline(always)]
fn long(a: V) -> f32 {
    V::splat(a.dot(a)).sqrt().x()
}
#[inline(always)]
fn ahead(p: &Pose) -> V {
    let a = cross(p.back, p.side);
    a * (1.0 / long(a).max(1e-12))
}
#[inline(always)]
unsafe fn turned(b: usize, i: usize) -> V {
    unsafe {
        let (p, s) = (&TO[SLICES * b + i / PER], STILL[NODES * b + i]);
        p.side * s.x() + p.back * s.y() + ahead(p) * (s.z() * BODY[b].width)
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn flesh_kick() {
    unsafe {
        let Kick { body, slice, wide, out, way } = KICK;
        let b = body as usize;
        for i in 0..SLICES {
            let far = (i as f32 - slice) / wide;
            let much = 1.0 / ((1.0 + far * far * 0.5) * (1.0 + far * far * 0.5));
            if much < 0.02 {
                continue;
            }
            let p = &TO[SLICES * b + i];
            for n in 0..PER {
                let edge = (off(n % ROW).abs().max(off(n / ROW).abs())) * 0.5;
                // It gets taller and slimmer, since it cannot get more, and so it swings.
                let more = (p.back * (off(n / ROW) / long(p.back)) - p.side * (0.8 * off(n % ROW) / long(p.side))) * (0.5 * out);
                SPEED[NODES * b + PER * i + n] += (V::new(way[0], way[1], way[2], 0.0) * (0.35 + 0.65 * edge) + more) * much;
            }
        }
    }
}

/// Everything has become so many times smaller, or lies beside another place.
#[unsafe(no_mangle)]
pub extern "C" fn flesh_scale(by: f32, x: f32, y: f32) {
    unsafe {
        let (k, d) = (V::new(by, by, by, 1.0 / (by * by * by)), V::new(x, y, 0.0, 0.0));
        for i in 0..ALL {
            X[i] = X[i] * k + d;
            SPEED[i] = SPEED[i] * V::new(by, by, by, 0.0);
        }
        for v in GOES.iter_mut().chain(FLUNG.iter_mut()) {
            *v = *v * by;
        }
        for v in SOFT.iter_mut().flatten().flatten().chain(LAST.iter_mut().flatten().flatten()) {
            *v = *v * by;
        }
        for p in FROM.iter_mut().chain(TO.iter_mut()) {
            *p = Pose { at: p.at * by * XYZ + d, side: p.side * by, back: p.back * by };
        }
    }
}

/// Places on the skin, twelve around each slice: which four nodes they lie between.
const TURN: [(f32, f32); AROUND] = [
    (1.0, 0.0),
    (0.8660254, 0.5),
    (0.5, 0.8660254),
    (0.0, 1.0),
    (-0.5, 0.8660254),
    (-0.8660254, 0.5),
    (-1.0, 0.0),
    (-0.8660254, -0.5),
    (-0.5, -0.8660254),
    (0.0, -1.0),
    (0.5, -0.8660254),
    (0.8660254, -0.5),
];
#[derive(Clone, Copy)]
struct Spot {
    node: usize,
    part: [f32; 4],
}
const NEXT: [usize; 4] = [0, 1, ROW, ROW + 1];
const SPOT: [Spot; AROUND] = {
    let mut all = [Spot { node: 0, part: [0.0; 4] }; AROUND];
    let mut m = 0;
    while m < AROUND {
        // The first looks to the back, the fourth to the side.
        let (up, side) = (2.0 + 2.0 * TURN[m].0, 2.0 + 2.0 * TURN[m].1);
        let j = if side >= 3.999 { 3 } else { side as usize };
        let k = if up >= 3.999 { 3 } else { up as usize };
        let (a, b) = (side - j as f32, up - k as f32);
        let part = [(1.0 - a) * (1.0 - b), a * (1.0 - b), (1.0 - a) * b, a * b];
        all[m] = Spot { node: ROW * k + j, part };
        m += 1;
    }
    all
};
#[inline(always)]
unsafe fn on_skin(first: usize, m: usize) -> V {
    unsafe {
        let s = &SPOT[m];
        (0..4).fold(V::ZERO, |sum, c| sum + X[first + s.node + NEXT[c]] * s.part[c])
    }
}

/// Two that touch: both are pressed flat where they meet, the smaller one more.
unsafe fn meet(a: usize, b: usize, dt: f32) -> f32 {
    unsafe {
        let middle = |b: usize, i: usize| X[NODES * b + PER * i + PER / 2];
        let mut near = (f32::MAX, 0, 0);
        for i in 0..SLICES {
            for j in 0..SLICES {
                let d = middle(b, j) - middle(a, i);
                // Two slices that are thick meet before two that are thin.
                let thick = long(TO[SLICES * a + i].back) + long(TO[SLICES * b + j].back);
                let far = d.dot(d) / (thick * thick);
                if far < near.0 {
                    near = (far, i, j);
                }
            }
        }
        let (far, i, j) = near;
        if far > 9.0 {
            return 0.0;
        }
        // Softly over the slices around the nearest two.
        let around = |b: usize, i: usize| {
            let (p, q) = (i.saturating_sub(1), (i + 1).min(SLICES - 1));
            middle(b, p) * 0.25 + middle(b, i) * 0.5 + middle(b, q) * 0.25
        };
        let mut n = (around(b, j) - around(a, i)) * XYZ;
        n = n * V::new(1.0, 1.0, 0.25, 0.0);
        let size = long(n);
        if size < 1e-6 {
            return 0.0;
        }
        n = n * (1.0 / size);
        let part = |b: usize, i: usize| (SLICES * b + i.saturating_sub(4)..SLICES * b + (i + 5).min(SLICES), ());
        let ((ours, _), (theirs, _)) = (part(a, i), part(b, j));
        let (mut out, mut back) = (f32::MIN, f32::MAX);
        for s in ours.clone() {
            for m in 0..AROUND {
                out = out.max(on_skin(PER * s, m).dot(n));
            }
        }
        for s in theirs.clone() {
            for m in 0..AROUND {
                back = back.min(on_skin(PER * s, m).dot(n));
            }
        }
        if out <= back {
            return 0.0;
        }
        let (wa, wb) = (BODY[a].width, BODY[b].width);
        // The plane between them. A large one hardly gives.
        let plane = out - (out - back) * (wb / (wa + wb));
        for (range, way, b) in [(ours, 1.0f32, a), (theirs, -1.0, b)] {
            // Each slice gives as a whole and softly, most where it is pressed and nothing in its middle, or its skin would get corners.
            let mut deep = [0.0f32; SLICES + 2];
            for s in range.clone() {
                let mut far = 0.0f32;
                for m in 0..AROUND {
                    far = far.max((on_skin(PER * s, m).dot(n) - plane) * way);
                }
                deep[s - SLICES * b + 1] = far;
            }
            let most = 1.6 * BODY[b].width * dt;
            for s in 0..SLICES {
                let give = 0.25 * deep[s] + 0.5 * deep[s + 1] + 0.25 * deep[s + 2];
                if give <= 0.0 {
                    continue;
                }
                let first = NODES * b + PER * s;
                // Of what lies at the plane all of it gives, and of what is half its width behind that nothing.
                let half = 0.5 * BODY[b].width;
                for i in 0..PER {
                    let u = (1.0 + (X[first + i].dot(n) - plane) * way / half).clamp(0.0, 1.2);
                    X[first + i] += n * (-way * (0.6 * give).min(most) * u * u);
                }
            }
        }
        (out - back) / wa.min(wb)
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn flesh_run(steps: u32, dt: f32, pairs: usize) {
    unsafe {
        PRESSED.fill(0.0);
        for b in 0..BODIES {
            if BODY[b].is_on != 0 {
                weigh(b);
            }
        }
        let all = steps as f32 * dt;
        for b in 0..BODIES {
            if BODY[b].is_on == 0 {
                continue;
            }
            let most = 70.0 * BODY[b].width;
            for s in SLICES * b..SLICES * (b + 1) {
                let goes = (TO[s].at - FROM[s].at) * (1.0 / all);
                // Just put there it has not been thrown.
                if BODY[b].is_on == 2 {
                    GOES[s] = goes;
                }
                let mut flung = (goes - GOES[s]) * (1.0 / all) * XYZ;
                let size = long(flung);
                if size > most {
                    flung = flung * (most / size);
                }
                GOES[s] = goes;
                FLUNG[s] += (flung - FLUNG[s]) * (all / (all + JOLT));
            }
            BODY[b].is_on = 1;
        }
        for step in 0..steps {
            let part = (step + 1) as f32 / steps as f32;
            for b in 0..BODIES {
                let own = &BODY[b];
                if own.is_on == 0 {
                    continue;
                }
                let flow = V::new(own.flow[0], own.flow[1], own.flow[2], 0.0);
                for s in 0..SLICES {
                    let (from, to) = (&FROM[SLICES * b + s], &TO[SLICES * b + s]);
                    let goal = Pose::between(from, to, part);
                    let goes = Pose { at: to.at - from.at, side: to.side - from.side, back: to.back - from.back };
                    let per = 1.0 / (steps as f32 * dt);
                    // The head is led more firmly than the rest.
                    let firm = if s < 3 { 1.6 } else { 1.0 };
                    let limit = own.limit * own.width;
                    // The beat of its tail hardly shakes it, a stop does.
                    let jolt = FLUNG[SLICES * b + s];
                    let hard = long(jolt);
                    let jolt = jolt * (-own.heavy * hard / (hard + 14.0 * own.width));
                    for n in 0..PER {
                        let i = NODES * b + PER * s + n;
                        let (j, k) = (n % ROW, n / ROW);
                        let off_ = (goal.node(j, k) - X[i]) * XYZ;
                        let speed = goes.node(j, k) * XYZ * per;
                        let far = off_.dot(off_) / (limit * limit);
                        let hold = own.holds * (HOLD[n] * firm + 0.10 * far * far.min(9.0));
                        let damp = own.damps * (HOLD[n] * firm + 0.02 + 0.10 * far.min(4.0));
                        let v = SPEED[i] + (off_ * hold.min(0.25 / (dt * dt)) + (speed - SPEED[i]) * damp.min(0.4 / dt) + jolt * HEAVY[n] + flow) * dt;
                        PREV[i] = X[i];
                        X[i] += v * V::new(dt, dt, dt, 0.0);
                    }
                }
                let forth = step & 1 == 0;
                for s in 0..SLICES - 1 {
                    let s = if forth { s } else { SLICES - 2 - s };
                    for q in 0..4 {
                        sweep(NODES * b + PER * s, own.size[s], if forth { q } else { 3 - q }, X.as_mut_ptr(), PREV.as_ptr(), CREEP[SLICES * b + s].as_mut_ptr(), &own.stiffness, dt);
                    }
                }
            }
            for p in 0..pairs {
                let hard = meet(PAIR[p][0] as usize, PAIR[p][1] as usize, dt);
                PRESSED[p] = PRESSED[p].max(hard);
            }
            for b in 0..BODIES {
                if BODY[b].is_on == 0 {
                    continue;
                }
                let most = 60.0 * BODY[b].width;
                for i in NODES * b..NODES * (b + 1) {
                    let v = (X[i] - PREV[i]) * V::new(1.0 / dt, 1.0 / dt, 1.0 / dt, 0.0);
                    let fast = v.dot(v);
                    SPEED[i] = if fast < most * most { v } else if fast.is_finite() { v * (most / long(v)) } else { V::ZERO };
                }
            }
        }
        FROM.copy_from_slice(&TO);
    }
}

/// So much of it shifts as a whole, and so much one end swells and the belly swings out instead.
const WHOLE: f32 = 0.25;
const SWELLS: f32 = 1.25;
const BELLY: f32 = 1.3;
/// So much one sees of how back and belly slide along each other.
const SLIDES: f32 = 0.22;

/// The four longest waves along a body, as polynomials that have nothing to do with each other.
fn waves() -> &'static [[f32; SLICES]; 4] {
    static mut WAVES: [[f32; SLICES]; 4] = [[0.0; SLICES]; 4];
    unsafe {
        if WAVES[0][0] == 0.0 {
            for n in 0..4 {
                for s in 0..SLICES {
                    let t = 2.0 * s as f32 / (SLICES - 1) as f32 - 1.0;
                    WAVES[n][s] = [1.0, t, t * t, t * t * t][n];
                }
                for m in 0..n {
                    let same = (0..SLICES).fold(0.0, |sum, s| sum + WAVES[n][s] * WAVES[m][s]);
                    for s in 0..SLICES {
                        WAVES[n][s] -= same * WAVES[m][s];
                    }
                }
                let size = V::splat((0..SLICES).fold(0.0, |sum, s| sum + WAVES[n][s] * WAVES[n][s])).sqrt().x();
                for s in 0..SLICES {
                    WAVES[n][s] /= size;
                }
            }
        }
        &*(&raw const WAVES)
    }
}

/// Each slice becomes more like those before and behind it.
fn smooth<const N: usize>(all: &mut [[V; N]; SLICES], times: usize) {
    for _ in 0..times {
        let was = *all;
        for s in 0..SLICES {
            let (p, q) = (s.saturating_sub(1), (s + 1).min(SLICES - 1));
            for m in 0..N {
                all[s][m] = was[p][m] * 0.25 + was[s][m] * 0.5 + was[q][m] * 0.25;
            }
        }
    }
}

/// How far the flesh is from where the spine has it, on the grid of the picture.
#[unsafe(no_mangle)]
pub extern "C" fn flesh_show(dt: f32) {
    unsafe {
        for b in 0..BODIES {
            let own = &BODY[b];
            if own.is_on == 0 {
                continue;
            }
            let mut slice = [[V::ZERO; AROUND + 1]; SLICES];
            let mut whole = [[V::ZERO; 3]; SLICES];
            let limit = own.limit * own.width * 1.6;
            for s in 0..SLICES {
                let mut away = [V::ZERO; PER];
                for n in 0..PER {
                    let i = PER * s + n;
                    let d = (X[NODES * b + i] - TO[SLICES * b + s].node(n % ROW, n / ROW) - turned(b, i)) * XYZ;
                    // Never further than a part of its width, however it is flung about.
                    let far = long(d) / limit;
                    away[n] = d * (own.shows / (1.0 + far * far * far).max(1.0));
                }
                // As a whole a slice moves, gets taller, wider or slanted: that is what one is to see. What is left over are small folds.
                let (mut middle, mut side, mut back) = (V::ZERO, V::ZERO, V::ZERO);
                for n in 0..PER {
                    middle += away[n] * (1.0 / PER as f32);
                    side += away[n] * (off(n % ROW) / 50.0);
                    back += away[n] * (off(n / ROW) / 50.0);
                }
                // Back and belly do not slide against each other much: a blunt body would look like a stone cut aslant.
                let to = ahead(&TO[SLICES * b + s]);
                side = side - to * (side.dot(to) * (1.0 - SLIDES));
                back = back - to * (back.dot(to) * (1.0 - SLIDES));
                whole[s] = [middle, side, back];
                for m in 0..AROUND {
                    let spot = &SPOT[m];
                    let here = (0..4).fold(V::ZERO, |sum, c| sum + away[spot.node + NEXT[c]] * spot.part[c]);
                    let here = here - to * (here.dot(to) * (1.0 - SLIDES));
                    let middle = middle - to * (middle.dot(to) * (1.0 - SLIDES));
                    slice[s][m + 1] = here - middle - back * (2.0 * TURN[m].0) - side * (2.0 * TURN[m].1);
                }
            }
            let soon = dt / (dt + FOLLOWS);
            for s in 0..SLICES {
                let soft = &mut SOFT[b][s];
                for (n, now) in whole[s].iter_mut().chain(slice[s][1..].iter_mut()).enumerate() {
                    soft[n] += (*now - soft[n]) * soon;
                    *now = soft[n];
                }
            }
            // What one is to see are waves as long as the body: a smooth line through all slices. Of what is shorter only a part is left, softly, or it would be corners.
            let mut long_ = [[V::ZERO; 3]; SLICES];
            for wave in &*waves() {
                for m in 0..3 {
                    let much = (0..SLICES).fold(V::ZERO, |sum, s| sum + whole[s][m] * wave[s]);
                    for s in 0..SLICES {
                        long_[s][m] += much * wave[s];
                    }
                }
            }
            for s in 0..SLICES {
                for m in 0..3 {
                    whole[s][m] = whole[s][m] - long_[s][m];
                }
            }
            smooth(&mut whole, 4);
            for s in 0..SLICES {
                for m in 0..3 {
                    whole[s][m] = long_[s][m] + whole[s][m] * 0.45;
                }
            }
            smooth(&mut slice, 6);
            // All of it is thrown one way: a fish that is only somewhere else would show nothing of that. So it becomes shape. The end that it is
            // thrown to swells and the other one gets slim, and the belly swings out while the back stays.
            let thrown = (0..SLICES).fold(V::ZERO, |sum, s| sum + whole[s][0]) * (1.0 / SLICES as f32);
            for s in 0..SLICES {
                let [middle, side, back] = whole[s];
                let p = &TO[SLICES * b + s];
                let along = s as f32 / (SLICES - 1) as f32;
                let (to, up) = (ahead(p), p.back * (1.0 / long(p.back).max(1e-9)));
                let (forth, high) = (thrown.dot(to), thrown.dot(up));
                let middle = middle - thrown * (1.0 - WHOLE);
                let swells = SWELLS * forth / own.width * (1.0 - 2.1 * along);
                let round = 1.0 - (2.0 * along - 0.75) * (2.0 * along - 0.75);
                slice[s][0] = middle;
                for m in 0..AROUND {
                    let (c, a) = TURN[m];
                    let belly = 0.5 * (1.0 - c);
                    let shape = (p.back * c + p.side * a) * (2.0 * swells) + (up * (BELLY * high) + to * (0.45 * BELLY * forth)) * (belly * belly * round.max(0.0));
                    slice[s][m + 1] = slice[s][m + 1] * 0.6 + middle + back * (2.0 * c) + side * (2.0 * a) + shape;
                }
            }
            // No place on it ever goes faster than this: jelly has no snap.
            for s in 0..SLICES {
                let middle = slice[s][0];
                for m in 0..=AROUND {
                    // Its skin beside its middle, and that by itself.
                    let (most, to) = if m == 0 { (FASTEST[0], middle) } else { (FASTEST[1], slice[s][m] - middle) };
                    let most = most * own.width * dt;
                    let last = &mut LAST[b][s][m];
                    let go = to - *last;
                    let far = long(go);
                    *last = if far > most { *last + go * (most / far) } else { to };
                    slice[s][m] = if m == 0 { *last } else { *last + slice[s][0] };
                }
            }
            for i in 0..ALONG {
                let along = i as f32 / (ALONG - 1) as f32 / own.ends;
                let u = (along * (SLICES - 1) as f32).min(SLICES as f32 - 1.001);
                let a = u as usize;
                let t = u - a as f32;
                let (o, d) = (a.saturating_sub(1), (a + 2).min(SLICES - 1));
                let w = [0.5 * t * (t * (2.0 - t) - 1.0), 0.5 * (t * t * (3.0 * t - 5.0) + 2.0), 0.5 * t * (t * (4.0 - 3.0 * t) + 1.0), 0.5 * t * t * (t - 1.0)];
                // Behind the flesh the tail hangs on, and is led by the spine again.
                let left = 1.0 - ((along - 1.0) / 0.45).clamp(0.0, 1.0);
                let left = left * left * (3.0 - 2.0 * left);
                for m in 0..=AROUND {
                    let sum = slice[o][m] * w[0] + slice[a][m] * w[1] + slice[a + 1][m] * w[2] + slice[d][m] * w[3];
                    OUT[b][ALONG * m + i] = sum * left;
                }
            }
        }
    }
}
