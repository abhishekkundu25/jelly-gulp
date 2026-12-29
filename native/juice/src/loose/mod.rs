//! Juice in the water, as particles, from the liquid of Pudding Panic.
//!
//! Smoothed particles (SPH), with a thickness by the forces between pairs that is solved for the end of the step
//! (Weiler and others, 2018), a pressure that keeps the density from growing (Ihmsen and others, 2014; Bender and
//! Koschier, 2015), and a surface tension by the pull of pairs on each other (Tartakovsky and Meakin, 2005). Walls act
//! as if there were liquid behind them that moves with them.

mod kernel;
mod lumps;
mod motion;
mod pairs;
mod thread;
mod turn;
pub mod walls;
pub mod world;

use crate::lane::V;
use core::ptr::addr_of_mut;
use walls::Walls;
use world::*;

static mut WORLD: World = unsafe { core::mem::zeroed() };
static mut WALLS_NOW: Walls = unsafe { core::mem::zeroed() };

pub fn world() -> &'static mut World {
    unsafe { &mut *addr_of_mut!(WORLD) }
}
pub fn walls() -> &'static mut Walls {
    unsafe { &mut *addr_of_mut!(WALLS_NOW) }
}

/// Its kinematic viscosity, and its surface tension by its density. In water it hangs together in soft tongues.
const JUICE: Kind = Kind { thick: 0.12, tension: 0.22 };

/// A substep is never longer than this, and is so short that the fastest particle goes no farther than `FARTHEST` in it,
/// unless there are too many particles for more substeps.
const LONGEST: f32 = 1.0 / 55.0;
const FARTHEST: f32 = 1.2 * GAP;
const MOST_STEPS: usize = 3;
const BUSY: usize = 1000;

pub fn prepare() {
    kernel::prepare();
    let w = world();
    w.liquid = JUICE;
    w.count = 0;
}

/// Adds one particle, where 1 is the mass of a whole one, that hangs there for some seconds before it melts.
pub fn add(kind: u8, mass: f32, at: [f32; 3], speed: [f32; 3], lasts: f32) {
    let w = world();
    let i = w.count;
    if i == MOST {
        return;
    }
    w.count += 1;
    w.x[i] = V::new(at[0], at[1], at[2]);
    w.v[i] = V::new(speed[0], speed[1], speed[2]);
    w.place[3 * i..3 * i + 3].copy_from_slice(&at);
    w.mass[i] = mass;
    w.volume[i] = mass * VOLUME;
    w.kind[i] = kind;
    w.left[i] = lasts;
    w.press[i] = 0.0;
    w.dense[i] = 1.0;
}

/// Moves everything on by `dt`. `water` tells how fast the water goes at a place.
pub fn step(dt: f32, water: impl Fn(V) -> V) {
    let w = world();
    let mut fastest = 0f32;
    for i in 0..w.count {
        fastest = fastest.max(w.v[i].length());
        w.walls[i] = [walls().near(w.x[i], dt)];
        w.water[i] = water(w.x[i]);
    }
    let least = (dt / LONGEST) as usize + 1;
    let steps = ((fastest * dt / FARTHEST) as usize + 1).min(MOST_STEPS).min(BUSY / w.count.max(1) + 1).max(least);
    let h = dt / steps as f32;
    for s in 0..steps {
        pairs::find(w);
        if s == 0 && thread::change(w) {
            write_places(w);
            pairs::find(w);
        }
        motion::step(w, h, true);
        write_places(w);
    }
    let mut i = w.count;
    while i > 0 {
        i -= 1;
        let (x, v) = (w.x[i], w.v[i]);
        if !(x.dot(x) + v.dot(v)).is_finite() {
            drop_one(w, i);
            continue;
        }
        let near = w.walls[i][0].plane;
        w.wall[4 * i..4 * i + 4].copy_from_slice(&[near.x(), near.y(), near.z(), near.w()]);
    }
}

pub fn write_places(w: &mut World) {
    for i in 0..w.count {
        let x = w.x[i];
        w.place[3 * i] = x.x();
        w.place[3 * i + 1] = x.y();
        w.place[3 * i + 2] = x.z();
    }
}

/// The last one takes its place.
pub fn drop_one(w: &mut World, i: usize) {
    w.count -= 1;
    let last = w.count;
    w.x[i] = w.x[last];
    w.v[i] = w.v[last];
    w.mass[i] = w.mass[last];
    w.volume[i] = w.volume[last];
    w.kind[i] = w.kind[last];
    w.walls[i] = w.walls[last];
    w.press[i] = w.press[last];
    w.dense[i] = w.dense[last];
    w.left[i] = w.left[last];
    w.water[i] = w.water[last];
    w.place.copy_within(3 * last..3 * last + 3, 3 * i);
    w.wall.copy_within(4 * last..4 * last + 4, 4 * i);
}
