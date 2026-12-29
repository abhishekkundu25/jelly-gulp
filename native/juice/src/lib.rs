//! Juice that flies about in the water as particles (`loose`): it hangs together in tongues, tears into drops, curls with the water, runs
//! around bodies, and shrinks until nothing is left. It has no floor and no weight. One is as wide as TypeScript says (src/water/juice.ts),
//! and all places are beside one that it chooses. The picture gets it as spots that melt into one another.
#![no_std]
#![allow(static_mut_refs)]
mod lane;
mod loose;

use core::ptr::addr_of_mut;
use lane::{V, sin};
use loose::world::{GAP, MOST, VOLUME};
use loose::{walls, world};

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}

/// How fast the water goes, as the game says: places so far apart, around the middle of what one sees.
const NX: usize = 25;
const NY: usize = 17;
static mut APART: f32 = 1.0;
static mut FLOW: [[f32; 2]; NX * NY] = [[0.0; 2]; NX * NY];
static mut MIDDLE: [f32; 2] = [0.0; 2];
static mut TIME: f32 = 0.0;

/// The colours, as they are seen.
static mut PALETTE: [[f32; 4]; 8] = [[0.0; 4]; 8];
/// What the picture gets: where each is and how large, and its colour and how much of it there is.
static mut PLACE: [[f32; 4]; MOST] = [[0.0; 4]; MOST];
static mut DYE: [[f32; 4]; MOST] = [[0.0; 4]; MOST];

/// Once its time is over a particle melts so much of itself in a second, and a little all the while where it lies open to the water. With less than
/// a crumb it is gone.
const MELTS: f32 = 0.9;
const WASHES: f32 = 0.10;
const CRUMB: f32 = 0.04;
/// Eddies of the water that are too small for the game: how fast, how narrow, and how quickly they change.
const EDDIES: [(f32, f32, f32); 2] = [(0.42, 2.1, 0.5), (0.26, 4.7, 1.1)];

/// What the game says about a place, read between four of its numbers, and the eddies.
#[inline(always)]
fn water(at: V) -> V {
    let (x, y, z) = (at.x(), at.y(), at.z());
    let (u, v) = unsafe { ((x - MIDDLE[0]) / APART + (NX / 2) as f32, (y - MIDDLE[1]) / APART + (NY / 2) as f32) };
    let (u, v) = (u.max(0.0).min(NX as f32 - 1.001), v.max(0.0).min(NY as f32 - 1.001));
    let (i, j) = (u as usize, v as usize);
    let (s, t) = (u - i as f32, v - j as f32);
    let n = i + NX * j;
    let of = |k: usize| unsafe { (FLOW[n][k] * (1.0 - s) + FLOW[n + 1][k] * s) * (1.0 - t) + (FLOW[n + NX][k] * (1.0 - s) + FLOW[n + NX + 1][k] * s) * t };
    let mut sum = V::new(of(0), of(1), -0.7 * z);
    let time = unsafe { TIME };
    for (fast, narrow, turns) in EDDIES {
        let (a, b, c) = (narrow * x + turns * time, narrow * y - 0.8 * turns * time, narrow * z + 0.6 * turns * time);
        // Nothing of it is pressed together: each part goes across the way that it changes.
        sum += V::new(sin(b + 1.3) + sin(c), sin(c + 2.1) + sin(a), sin(a + 0.7) + sin(b)) * fast;
    }
    sum
}

/// Call it once.
#[unsafe(no_mangle)]
pub extern "C" fn prepare() {
    loose::prepare();
}
/// Where the lists are: balls, flow, palette, place, dye.
#[unsafe(no_mangle)]
pub extern "C" fn address(of: u32) -> usize {
    match of {
        0 => addr_of_mut!(walls().balls) as usize,
        1 => addr_of_mut!(FLOW) as usize,
        2 => addr_of_mut!(PALETTE) as usize,
        3 => addr_of_mut!(PLACE) as usize,
        _ => addr_of_mut!(DYE) as usize,
    }
}
/// How many particles there are.
#[unsafe(no_mangle)]
pub extern "C" fn flying() -> usize {
    world().count
}
#[unsafe(no_mangle)]
pub extern "C" fn clear() {
    world().count = 0;
}

/// Throws one particle, where 1 is the mass of a whole one, that hangs for so many seconds before it melts.
#[unsafe(no_mangle)]
pub extern "C" fn throw(colour: usize, mass: f32, x: f32, y: f32, z: f32, vx: f32, vy: f32, vz: f32, lasts: f32) {
    loose::add(colour as u8, mass, [x, y, z], [vx, vy, vz], lasts);
}

/// All places are beside another one from now on, and so many times as large in numbers. What gets too small for a particle melts.
#[unsafe(no_mangle)]
pub extern "C" fn change(x: f32, y: f32, by: f32) {
    let w = world();
    for i in 0..w.count {
        w.x[i] = (w.x[i] - V::new(x, y, 0.0)) * by;
        w.v[i] = w.v[i] * by;
        w.mass[i] = (w.mass[i] * by * by * by).min(1.2);
        w.volume[i] = w.mass[i] * VOLUME;
    }
    loose::write_places(w);
}

/// Moves everything on, with `count` balls in the way. What one sees is around `x`, `y`, and the places of the flow are `apart`.
#[unsafe(no_mangle)]
pub extern "C" fn step(dt: f32, count: usize, x: f32, y: f32, apart: f32) {
    unsafe {
        MIDDLE = [x, y];
        APART = apart;
        TIME += dt;
        if TIME > 6283.0 {
            TIME -= 6283.0;
        }
    }
    walls().count = count.min(loose::walls::MOST_BALLS);
    loose::step(dt, water);
    let w = world();
    let mut i = w.count;
    while i > 0 {
        i -= 1;
        w.left[i] -= dt;
        let mut gone = WASHES * (1.15 - w.dense[i]).max(0.0) * dt;
        if w.left[i] < 0.0 {
            gone += MELTS * dt;
        }
        let left = w.mass[i] - gone;
        if left < CRUMB {
            loose::drop_one(w, i);
        } else {
            w.mass[i] = left;
            w.volume[i] = left * VOLUME;
        }
    }
}

/// The spots for the picture, in the sea: one is `unit` wide there, and lies at `x`, `y` beside the middle of what one sees. Each is `wide` gaps
/// wide when it is whole, and `much` thick. Those beyond `far_x` and `far_y` are left out. Says how many there are.
#[unsafe(no_mangle)]
pub extern "C" fn spots(x: f32, y: f32, unit: f32, wide: f32, much: f32, far_x: f32, far_y: f32) -> usize {
    let w = world();
    let mut n = 0;
    for i in 0..w.count {
        let (px, py) = (x + w.x[i].x() * unit, y + w.x[i].y() * unit);
        // A third of the volume is about a tenth less wide than it should be, which nobody sees.
        let part = w.mass[i].min(1.2);
        let size = lane::sqrt(part) * 0.62 + part * 0.38;
        let size = (0.45 + 0.55 * size) * wide * GAP * unit * if part < 0.2 { 0.4 + 3.0 * part } else { 1.0 };
        if px.abs() > far_x + size || py.abs() > far_y + size {
            continue;
        }
        unsafe {
            let [r, g, b, _] = PALETTE[w.kind[i] as usize & 7];
            PLACE[n] = [px, py, size, 0.0];
            DYE[n] = [r, g, b, much];
        }
        n += 1;
    }
    n
}
