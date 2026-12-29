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
    /// How much a second the water takes of what the flesh does beside its spine.
    quiets: f32,
    /// Its clock, in radians a second.
    pace: f32,
    /// How wide it is, for limits.
    width: f32,
    /// 1 while it is in use.
    is_on: u32,
    spare: [f32; 4],
    /// Rest sizes of each slab: along, to the side and up.
    size: [[f32; 3]; SLICES],
    /// From nose to tail, where the slices end, 0 to 1.
    ends: f32,
    /// How much of the flesh one sees, and how far it may ever stand off, in widths.
    shows: f32,
    limit: f32,
    /// How much of the swing one sees that swimming alone sets off: less in yours, which one looks at all the time.
    calm: f32,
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
/// What pushes each node just now, for each second.
static mut PUSH: [V; ALL] = [V::ZERO; ALL];
static mut KICK: Kick = unsafe { core::mem::zeroed() };
/// For the picture: how far each place of the skin is from where the spine has it, and before them the middle of each station.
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

/// The core: the middle of a slice and what is next to it. It has no motion of its own, it is where the spine is. So nothing of it can ring, and what swings is
/// only the flesh around it.
const fn is_core(n: usize) -> bool {
    let (j, k) = (n % ROW, n / ROW);
    (j == 2 && k >= 1 && k <= 3) || (k == 2 && j >= 1 && j <= 3)
}

/// A slice thinner than this, from its middle to its back in widths, is all core: there is no room in it for anything that swings.
const THIN: f32 = 0.19;
#[inline(always)]
unsafe fn is_thin(b: usize, s: usize) -> bool {
    unsafe {
        let p = &TO[SLICES * b + s];
        2.0 * long(p.back).min(long(p.side)) < THIN * BODY[b].width
    }
}

/// One over the mass of each node, from the jelly in the cells around it.
unsafe fn weigh(b: usize) {
    unsafe {
        let size = &BODY[b].size;
        for i in 0..SLICES {
            let room = |s: usize| size[s][0] * size[s][1] * size[s][2] / 8.0;
            let thin = is_thin(b, i);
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
                    // What cannot be moved is told as endlessly heavy.
                    X[n] = X[n] * XYZ + V::new(0.0, 0.0, 0.0, if thin || is_core(ROW * k + j) { 0.0 } else { 1.0 / (slab * part) });
                }
            }
        }
    }
}

/// Puts a body where its spine is, at rest, and as it `turns` with that or quite straight.
unsafe fn lay(b: usize, turns: bool) {
    unsafe {
        let base = NODES * b;
        FROM[SLICES * b..SLICES * (b + 1)].copy_from_slice(&TO[SLICES * b..SLICES * (b + 1)]);
        for i in 0..NODES {
            X[base + i] = goal(b, i) + if turns { turned(b, i) } else { V::ZERO };
            SPEED[base + i] = V::ZERO;
        }
        CREEP[SLICES * b..SLICES * (b + 1)].fill([V::ZERO; 32]);
        weigh(b);
    }
}
#[inline(always)]
unsafe fn goal(b: usize, i: usize) -> V {
    unsafe { TO[SLICES * b + i / PER].node(i % PER % ROW, i % PER / ROW) }
}
#[unsafe(no_mangle)]
pub extern "C" fn flesh_lay(b: usize) {
    unsafe { lay(b, true) }
}
/// Finds out how the flesh of a body lies by itself. That takes `FINDS` steps, and it may be asked for some of them at a time.
const FINDS: u32 = 700;
#[unsafe(no_mangle)]
pub extern "C" fn flesh_find(b: usize, from: u32, to: u32) -> u32 {
    unsafe {
        let base = NODES * b;
        if from == 0 {
            lay(b, false);
        }
        // With the very forces of a run, but in honey.
        let dt = 1.0 / 480.0;
        let own = &BODY[b];
        for step in from..to.min(FINDS) {
            for i in 0..NODES {
                let n = base + i;
                PREV[n] = X[n];
                SPEED[n] = if X[n].w() == 0.0 { V::ZERO } else { SPEED[n] * 0.985 };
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
        if to < FINDS {
            return 0;
        }
        // As parts of the way from node to node, so that it holds for any size.
        for i in 0..NODES {
            let p = &TO[SLICES * b + i / PER];
            let d = (X[base + i] - goal(b, i)) * XYZ;
            let ahead = ahead(p);
            SPEED[base + i] = V::ZERO;
            STILL[base + i] = V::new(d.dot(p.side) / p.side.dot(p.side), d.dot(p.back) / p.back.dot(p.back), d.dot(ahead) / BODY[b].width, 0.0);
        }
        CREEP[SLICES * b..SLICES * (b + 1)].fill([V::ZERO; 32]);
        1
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
    unsafe { turned_of(&TO[SLICES * b + i / PER], b, i) }
}
/// How a node lies beside its place on a slice that lies so.
#[inline(always)]
unsafe fn turned_of(p: &Pose, b: usize, i: usize) -> V {
    unsafe {
        let s = STILL[NODES * b + i];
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

/// How hard the flesh of two that touch pushes, as times what would make it swing by its clock.
const PUSHES: f32 = 2.2;

/// Two that touch: both are pressed flat where they meet, the smaller one more. It is a soft force that grows with how deep they are in each other, and it
/// comes out of all slices that are near, not out of the nearest two: so neither how hard it is nor where it goes ever jumps.
unsafe fn meet(a: usize, b: usize) -> f32 {
    unsafe {
        let middle = |b: usize, i: usize| X[NODES * b + PER * i + PER / 2] * XYZ;
        let mut near = [[0.0f32; SLICES]; SLICES];
        let mut least = f32::MAX;
        for i in 0..SLICES {
            for j in 0..SLICES {
                let d = middle(b, j) - middle(a, i);
                // Two slices that are thick meet before two that are thin.
                let thick = long(TO[SLICES * a + i].back) + long(TO[SLICES * b + j].back);
                near[i][j] = d.dot(d) / (thick * thick) + 0.05;
                least = least.min(near[i][j]);
            }
        }
        if least > 9.0 {
            return 0.0;
        }
        let (mut from, mut to, mut all) = (V::ZERO, V::ZERO, 0.0);
        let (mut ours, mut theirs) = ([0.0f32; SLICES], [0.0f32; SLICES]);
        for i in 0..SLICES {
            for j in 0..SLICES {
                let part = least / near[i][j];
                let part = part * part * part;
                from += middle(a, i) * part;
                to += middle(b, j) * part;
                ours[i] += part;
                theirs[j] += part;
                all += part;
            }
        }
        let n = (to - from) * (1.0 / all) * V::new(1.0, 1.0, 0.25, 0.0);
        let size = long(n);
        let (wa, wb) = (BODY[a].width, BODY[b].width);
        // One that is before the middle of the other has no side to be pressed from.
        let clear = (size / (0.30 * wa.min(wb)) - 0.4).clamp(0.0, 1.0);
        if clear <= 0.0 {
            return 0.0;
        }
        let n = n * (1.0 / size);
        let (mut out, mut back) = (0.0f32, 0.0f32);
        // How far each reaches to the other one, as a mean over its near slices.
        for (b, share, way, reach) in [(a, &ours, 1.0f32, &mut out), (b, &theirs, -1.0, &mut back)] {
            for s in 0..SLICES {
                let mut far = f32::MIN;
                for m in 0..AROUND {
                    far = far.max(on_skin(NODES * b + PER * s, m).dot(n) * way);
                }
                *reach += far * share[s] / all;
            }
        }
        let deep = out + back;
        if deep <= 0.0 {
            return 0.0;
        }
        let plane = out - deep * (wb / (wa + wb));
        for (b, share, way) in [(a, &ours, 1.0f32), (b, &theirs, -1.0)] {
            let own = &BODY[b];
            let half = 0.5 * own.width;
            let most = share.iter().fold(0.0f32, |most, s| most.max(*s));
            for s in 0..SLICES {
                let hard = PUSHES * own.pace * own.pace * clear * (share[s] / most);
                for n_ in NODES * b + PER * s..NODES * b + PER * (s + 1) {
                    // What stands over the plane between them is pushed back, and softly also what is a little behind it.
                    let over = ((X[n_].dot(n) - plane) * way + 0.12 * own.width).clamp(0.0, half);
                    PUSH[n_] += n * (-way * hard * over);
                }
            }
        }
        deep / wa.min(wb)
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
        PUSH.fill(V::ZERO);
        for p in 0..pairs {
            PRESSED[p] = meet(PAIR[p][0] as usize, PAIR[p][1] as usize);
        }
        for step in 0..steps {
            let part = (step + 1) as f32 / steps as f32;
            for b in 0..BODIES {
                let own = &BODY[b];
                if own.is_on == 0 {
                    continue;
                }
                let quiet = 1.0 - own.quiets * dt;
                for s in 0..SLICES {
                    let (from, to) = (&FROM[SLICES * b + s], &TO[SLICES * b + s]);
                    let goal = Pose::between(from, to, part);
                    let goes = Pose { at: to.at - from.at, side: to.side - from.side, back: to.back - from.back };
                    let per = 1.0 / (steps as f32 * dt);
                    for n in 0..PER {
                        let i = NODES * b + PER * s + n;
                        let (j, k) = (n % ROW, n / ROW);
                        PREV[i] = X[i];
                        if X[i].w() == 0.0 {
                            X[i] = goal.node(j, k) * XYZ + turned_of(&goal, b, PER * s + n);
                        } else {
                            // The water goes along with the body: what it holds back is only what the flesh does beside that.
                            let goes = goes.node(j, k) * XYZ * per;
                            X[i] += (goes + (SPEED[i] - goes) * quiet + PUSH[i] * dt) * V::new(dt, dt, dt, 0.0);
                        }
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
pub extern "C" fn flesh_show() {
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
                let middle = middle - thrown * (1.0 - WHOLE * own.calm);
                let swells = SWELLS * own.calm * forth / own.width * (1.0 - 2.1 * along);
                let round = 1.0 - (2.0 * along - 0.75) * (2.0 * along - 0.75);
                slice[s][0] = middle;
                for m in 0..AROUND {
                    let (c, a) = TURN[m];
                    let belly = 0.5 * (1.0 - c);
                    let shape = (p.back * c + p.side * a) * (2.0 * swells) + (up * (BELLY * high) + to * (0.45 * BELLY * forth)) * (belly * belly * round.max(0.0));
                    slice[s][m + 1] = slice[s][m + 1] * 0.6 + middle + back * (2.0 * c) + side * (2.0 * a) + shape;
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
