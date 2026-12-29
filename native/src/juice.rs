//! The juice in a clear belly: a real liquid of some hundred drops, seen from the side. It lies in the frame of the body, x from the nose
//! backwards and y to its back, in widths. Whatever the body does comes in as forces: it is thrown forward at a stop, up the walls in a
//! turn, and out to both ends as one flips round. Drops carry the way they go, a grid keeps them from being pressed together
//! (Zhu and Bridson, 2005), and each keeps the colour of the meal that it comes from.

use crate::lane::V;

const NX: usize = 30;
const NY: usize = 26;
const CELLS: usize = NX * NY;
const H: f32 = 0.05;
/// The lower left corner of the grid.
const LEFT: f32 = -0.06;
const LOW: f32 = -0.65;
const MOST: usize = 1300;
/// Half as far as two drops keep from each other, and so many of them fill a cell.
const HALF: f32 = 0.0118;
const FULL: f32 = 4.0;
/// The map that the picture gets, with a finer grid over the same place.
pub const WIDE: usize = 64;
pub const HIGH: usize = 56;
const FINE_X: f32 = NX as f32 * H / WIDE as f32;
const FINE_Y: f32 = NY as f32 * H / HIGH as f32;
const STATIONS: usize = 32;
const BUBBLES: usize = 16;

#[repr(C)]
#[derive(Clone, Copy)]
struct Drop {
    x: f32,
    y: f32,
    vx: f32,
    vy: f32,
    dye: V,
    age: f32,
    unused: [f32; 3],
}
const NONE: Drop = Drop { x: 0.0, y: 0.0, vx: 0.0, vy: 0.0, dye: V::ZERO, age: 0.0, unused: [0.0; 3] };

#[repr(C)]
#[derive(Clone, Copy)]
struct Bubble {
    x: f32,
    y: f32,
    radius: f32,
    vy: f32,
}

/// Told by TypeScript: how it is pulled, how the body turns in the plane of the picture and how quicker, and past whoever looks. Around which place.
#[repr(C)]
struct Forces {
    pull: [f32; 2],
    turn: f32,
    quicker: f32,
    round: f32,
    middle: [f32; 2],
    /// How far the belly reaches, and how much of its room the jelly wall takes.
    from: f32,
    to: f32,
    long: f32,
    bulge: f32,
}

struct Juice {
    drop: [Drop; MOST],
    count: usize,
    bubble: [Bubble; BUBBLES],
    forces: Forces,
    /// The wall above and below at each station.
    above: [f32; STATIONS],
    below: [f32; STATIONS],
    open: [f32; CELLS],
    u: [f32; CELLS],
    v: [f32; CELLS],
    was_u: [f32; CELLS],
    was_v: [f32; CELLS],
    weigh_u: [f32; CELLS],
    weigh_v: [f32; CELLS],
    thick: [f32; CELLS],
    first: [u16; CELLS + 1],
    sorted: [u16; MOST],
    sum: [V; WIDE * HIGH],
    map: [[u8; 4]; WIDE * HIGH],
    seed: u32,
}
static mut JUICE: Juice = unsafe { core::mem::zeroed() };

#[unsafe(no_mangle)]
pub extern "C" fn juice_address(of: u32) -> usize {
    unsafe {
        match of {
            0 => JUICE.map.as_ptr() as usize,
            1 => &raw const JUICE.forces as usize,
            2 => JUICE.above.as_ptr() as usize,
            3 => JUICE.below.as_ptr() as usize,
            4 => JUICE.bubble.as_ptr() as usize,
            _ => JUICE.drop.as_ptr() as usize,
        }
    }
}

fn root(a: f32) -> f32 {
    V::splat(a).sqrt().x()
}
/// Without the last number, which is something else.
const RGB: V = V(core::arch::wasm32::f32x4(1.0, 1.0, 1.0, 0.0));

impl Juice {
    fn random(&mut self) -> f32 {
        self.seed = self.seed.wrapping_mul(1664525).wrapping_add(1013904223);
        (self.seed >> 8) as f32 / 16777216.0
    }
    /// The walls at a place along the body.
    #[inline(always)]
    fn walls(&self, x: f32) -> (f32, f32) {
        let u = (x / self.forces.long * (STATIONS - 1) as f32).clamp(0.0, STATIONS as f32 - 1.001);
        let i = u as usize;
        let t = u - i as f32;
        (self.below[i] + (self.below[i + 1] - self.below[i]) * t, self.above[i] + (self.above[i + 1] - self.above[i]) * t)
    }
    /// Which cells lie in the belly.
    /// Its front is round like a drop where it has drawn back from the mouth.
    #[inline(always)]
    fn front(&self, y: f32) -> f32 {
        let y = y + 0.10;
        self.forces.from + self.forces.bulge * (y * y).min(0.20)
    }
    fn carve(&mut self) {
        for j in 0..NY {
            for i in 0..NX {
                let (x, y) = (LEFT + (i as f32 + 0.5) * H, LOW + (j as f32 + 0.5) * H);
                let (low, high) = self.walls(x);
                let is_in = x > self.front(y) && x < self.forces.to && y > low - 0.4 * H && y < high + 0.4 * H && i > 0 && j > 0 && i + 1 < NX && j + 1 < NY;
                self.open[i + NX * j] = if is_in { 1.0 } else { 0.0 };
            }
        }
    }
    /// Nothing gets through the wall.
    #[inline(always)]
    fn keep(&mut self, n: usize) {
        let mut d = self.drop[n];
        let (from, to) = (self.front(d.y) + HALF, self.forces.to - HALF);
        if d.x < from {
            d.x = from;
            d.vx = d.vx.max(0.0);
        }
        if d.x > to {
            d.x = to;
            d.vx = d.vx.min(0.0);
        }
        let (low, high) = self.walls(d.x);
        let (low, high) = (low + HALF, (high - HALF).max(low + HALF));
        if d.y < low || d.y > high {
            // Along a wall that is not level it slides.
            let is_low = d.y < low;
            let (b, a) = (self.walls(d.x - 0.02), self.walls(d.x + 0.02));
            let slope = (if is_low { a.0 - b.0 } else { a.1 - b.1 }) * 25.0;
            let size = 1.0 / root(1.0 + slope * slope);
            let (nx, ny) = if is_low { (-slope * size, size) } else { (slope * size, -size) };
            let deep = (if is_low { low - d.y } else { d.y - high }) * size;
            d.x += nx * deep;
            d.y += ny * deep;
            let into = d.vx * nx + d.vy * ny;
            if into < 0.0 {
                d.vx -= into * nx;
                d.vy -= into * ny;
            }
        }
        self.drop[n] = d;
    }
    #[inline(always)]
    fn cell(d: &Drop) -> usize {
        let (i, j) = (((d.x - LEFT) / H) as usize, ((d.y - LOW) / H) as usize);
        i.min(NX - 1) + NX * j.min(NY - 1)
    }
    /// Two drops at the same place move apart.
    fn part(&mut self) {
        self.first.fill(0);
        for d in &self.drop[..self.count] {
            self.first[Self::cell(d)] += 1;
        }
        let mut sum = 0;
        for f in self.first.iter_mut() {
            sum += *f;
            *f = sum;
        }
        for n in 0..self.count {
            let c = Self::cell(&self.drop[n]);
            self.first[c] -= 1;
            self.sorted[self.first[c] as usize] = n as u16;
        }
        let least = 4.0 * HALF * HALF;
        for j in 1..NY - 1 {
            for i in 1..NX - 1 {
                let c = i + NX * j;
                for a in self.first[c]..self.first[c + 1] {
                    let a_ = self.sorted[a as usize] as usize;
                    let mut p = self.drop[a_];
                    for jj in j - 1..=j + 1 {
                        for b in self.first[i - 1 + NX * jj]..self.first[i + 2 + NX * jj] {
                            let b_ = self.sorted[b as usize] as usize;
                            if b_ <= a_ {
                                continue;
                            }
                            let q = &mut self.drop[b_];
                            let (dx, dy) = (q.x - p.x, q.y - p.y);
                            let far = dx * dx + dy * dy;
                            if far < least && far > 1e-12 {
                                let far = root(far);
                                let push = 0.5 * (2.0 * HALF - far) / far;
                                p.x -= dx * push;
                                p.y -= dy * push;
                                q.x += dx * push;
                                q.y += dy * push;
                            }
                        }
                    }
                    self.drop[a_] = p;
                }
            }
        }
    }
    /// The four numbers of a list around a place, and how much each counts. `x` and `y` in cells.
    #[inline(always)]
    fn around(x: f32, y: f32) -> (usize, [f32; 4]) {
        let (x, y) = (x.clamp(0.0, NX as f32 - 1.001), y.clamp(0.0, NY as f32 - 1.001));
        let (i, j) = (x as usize, y as usize);
        let (s, t) = (x - i as f32, y - j as f32);
        (i + NX * j, [(1.0 - s) * (1.0 - t), s * (1.0 - t), (1.0 - s) * t, s * t])
    }
    fn to_grid(&mut self) {
        for list in [&mut self.u, &mut self.v, &mut self.weigh_u, &mut self.weigh_v, &mut self.thick] {
            list.fill(0.0);
        }
        for d in &self.drop[..self.count] {
            let (x, y) = ((d.x - LEFT) / H, (d.y - LOW) / H);
            for (list, weigh, value, x, y) in [(&mut self.u, &mut self.weigh_u, d.vx, x, y - 0.5), (&mut self.v, &mut self.weigh_v, d.vy, x - 0.5, y)] {
                let (c, w) = Self::around(x, y);
                for (n, w) in [c, c + 1, c + NX, c + NX + 1].into_iter().zip(w) {
                    list[n] += w * value;
                    weigh[n] += w;
                }
            }
            let (c, w) = Self::around(x - 0.5, y - 0.5);
            for (n, w) in [c, c + 1, c + NX, c + NX + 1].into_iter().zip(w) {
                self.thick[n] += w;
            }
        }
        for c in 0..CELLS {
            if self.weigh_u[c] > 0.0 {
                self.u[c] /= self.weigh_u[c];
            }
            if self.weigh_v[c] > 0.0 {
                self.v[c] /= self.weigh_v[c];
            }
        }
        // Nothing flows through a wall.
        for c in 1..CELLS {
            if self.open[c] * self.open[c - 1] == 0.0 {
                self.u[c] = 0.0;
            }
            if c >= NX && self.open[c] * self.open[c - NX] == 0.0 {
                self.v[c] = 0.0;
            }
        }
        self.was_u = self.u;
        self.was_v = self.v;
    }
    fn solve(&mut self) {
        for _ in 0..18 {
            for j in 1..NY - 1 {
                for i in 1..NX - 1 {
                    let c = i + NX * j;
                    if self.open[c] == 0.0 || self.first[c] == self.first[c + 1] {
                        continue;
                    }
                    let (l, r, b, t) = (self.open[c - 1], self.open[c + 1], self.open[c - NX], self.open[c + NX]);
                    let all = l + r + b + t;
                    if all == 0.0 {
                        continue;
                    }
                    let mut out = self.u[c + 1] - self.u[c] + self.v[c + NX] - self.v[c];
                    // Where there are too many they push away.
                    let more = self.thick[c] / FULL - 1.0;
                    if more > 0.0 {
                        out -= 0.9 * more;
                    }
                    let p = -out / all * 1.85;
                    self.u[c] -= l * p;
                    self.u[c + 1] += r * p;
                    self.v[c] -= b * p;
                    self.v[c + NX] += t * p;
                }
            }
        }
    }
    fn from_grid(&mut self, thick: f32) {
        for n in 0..self.count {
            let d = self.drop[n];
            let (x, y) = ((d.x - LEFT) / H, (d.y - LOW) / H);
            let mut speed = [d.vx, d.vy];
            for (k, (list, was, weigh, x, y)) in [(&self.u, &self.was_u, &self.weigh_u, x, y - 0.5), (&self.v, &self.was_v, &self.weigh_v, x - 0.5, y)].into_iter().enumerate() {
                let (c, w) = Self::around(x, y);
                let (mut sum, mut now, mut more) = (0.0, 0.0, 0.0);
                for (n, w) in [c, c + 1, c + NX, c + NX + 1].into_iter().zip(w) {
                    if weigh[n] > 0.0 {
                        sum += w;
                        now += w * list[n];
                        more += w * (list[n] - was[n]);
                    }
                }
                if sum > 0.0 {
                    // The more it takes the mean of the grid, the thicker it runs.
                    speed[k] = (now * thick + (speed[k] * sum + more) * (1.0 - thick)) / sum;
                }
            }
            self.drop[n].vx = speed[0];
            self.drop[n].vy = speed[1];
        }
    }
    fn step(&mut self, dt: f32) {
        let f = &self.forces;
        let (gx, gy, w, a, o, mx, my) = (f.pull[0], f.pull[1], f.turn, f.quicker, f.round, f.middle[0], f.middle[1]);
        for n in 0..self.count {
            let d = &mut self.drop[n];
            let (x, y) = (d.x - mx, d.y - my);
            let ax = gx + (w * w + o * o) * x + a * y + 2.0 * w * d.vy;
            let ay = gy + w * w * y - a * x - 2.0 * w * d.vx;
            d.vx = (d.vx + ax * dt).clamp(-9.0, 9.0);
            d.vy = (d.vy + ay * dt).clamp(-9.0, 9.0);
            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.age += dt;
        }
        self.part();
        for n in 0..self.count {
            self.keep(n);
        }
        self.sort();
        self.to_grid();
        self.solve();
        self.from_grid(0.05);
    }
    /// Which cells have any drops: `first` tells it as the ends of a list.
    fn sort(&mut self) {
        self.first.fill(0);
        for d in &self.drop[..self.count] {
            self.first[Self::cell(d) + 1] += 1;
        }
        for c in 1..=CELLS {
            self.first[c] += self.first[c - 1];
        }
    }
    /// Air goes up against the pull, is taken along, and is gone at the top.
    fn rise(&mut self, dt: f32) {
        let [gx, gy] = self.forces.pull;
        let size = root(gx * gx + gy * gy).max(1.0);
        for n in 0..BUBBLES {
            let mut b = self.bubble[n];
            if b.radius <= 0.0 {
                continue;
            }
            let (x, y) = ((b.x - LEFT) / H, (b.y - LOW) / H);
            let take = |list: &[f32; CELLS], x: f32, y: f32| {
                let (c, w) = Self::around(x, y);
                list[c] * w[0] + list[c + 1] * w[1] + list[c + NX] * w[2] + list[c + NX + 1] * w[3]
            };
            let (u, v) = (take(&self.u, x, y - 0.5), take(&self.v, x - 0.5, y));
            let climbs = 0.35 + 9.0 * b.radius;
            b.x += (0.9 * u - gx / size * climbs) * dt;
            b.y += (0.9 * v - gy / size * climbs) * dt;
            let (low, high) = self.walls(b.x);
            b.x = b.x.clamp(self.forces.from + b.radius, self.forces.to - b.radius);
            b.y = b.y.clamp(low + b.radius, (high - b.radius).max(low + b.radius));
            // Out of the juice it is nothing.
            if take(&self.thick, x - 0.5 - 0.5 * gx / size, y - 0.5 - 0.5 * gy / size) < 1.2 {
                b.vy += dt;
                if b.vy > 0.10 {
                    b.radius = 0.0;
                }
            } else {
                b.vy = 0.0;
            }
            self.bubble[n] = b;
        }
    }
    fn show(&mut self) {
        self.sum.fill(V::ZERO);
        const REACH: f32 = 3.0;
        for d in &self.drop[..self.count] {
            let (x, y) = ((d.x - LEFT) / FINE_X - 0.5, (d.y - LOW) / FINE_Y - 0.5);
            let own = d.dye * RGB + V::new(0.0, 0.0, 0.0, 1.0);
            let (from_x, from_y) = (((x - REACH).max(0.0)) as usize, ((y - REACH).max(0.0)) as usize);
            for j in from_y..((y + REACH) as usize + 1).min(HIGH) {
                let dy = (j as f32 - y) / REACH;
                for i in from_x..((x + REACH) as usize + 1).min(WIDE) {
                    let dx = (i as f32 - x) / REACH;
                    let near = 1.0 - dx * dx - dy * dy;
                    if near > 0.0 {
                        self.sum[i + WIDE * j] += own * (near * near);
                    }
                }
            }
        }
        // So much lies on a point where it is full.
        let full = 1.0471976 * REACH * REACH * (FULL * FINE_X * FINE_Y / (H * H));
        for (to, sum) in self.map.iter_mut().zip(&self.sum) {
            let much = sum.w();
            if much <= 0.0 {
                *to = [0; 4];
                continue;
            }
            let alpha = (0.72 * much / full).min(1.0);
            let c = *sum * (255.0 * alpha / much);
            *to = [c.x() as u8, c.y() as u8, c.z() as u8, (255.0 * alpha) as u8];
        }
    }
}

/// Empties it. The walls have to be told before.
#[unsafe(no_mangle)]
pub extern "C" fn juice_empty() {
    unsafe {
        JUICE.count = 0;
        JUICE.seed |= 1;
        JUICE.bubble = [Bubble { x: 0.0, y: 0.0, radius: 0.0, vy: 0.0 }; BUBBLES];
        JUICE.carve();
    }
}

/// So many drops of a colour come in around a place and fly apart. When it is full the oldest ones go. Says how many there are.
#[unsafe(no_mangle)]
pub extern "C" fn juice_pour(count: usize, x: f32, y: f32, wide: f32, speed: f32, red: f32, green: f32, blue: f32) -> usize {
    unsafe {
        let j = &mut JUICE;
        for _ in 0..count {
            let (a, b) = loop {
                let (a, b) = (2.0 * j.random() - 1.0, 2.0 * j.random() - 1.0);
                if a * a + b * b < 1.0 {
                    break (a, b);
                }
            };
            let n = if j.count < MOST {
                j.count += 1;
                j.count - 1
            } else {
                // The older of a few that chance picks.
                let mut old = (j.random() * MOST as f32) as usize % MOST;
                for _ in 0..5 {
                    let other = (j.random() * MOST as f32) as usize % MOST;
                    if j.drop[other].age > j.drop[old].age {
                        old = other;
                    }
                }
                old
            };
            j.drop[n] = Drop { x: x + wide * a, y: y + wide * b, vx: speed * a, vy: speed * b, dye: V::new(red, green, blue, 0.0), ..NONE };
            j.keep(n);
        }
        j.count
    }
}

/// So many of them go, the older ones first. Says how many are left.
#[unsafe(no_mangle)]
pub extern "C" fn juice_drink(count: usize) -> usize {
    unsafe {
        let j = &mut JUICE;
        for _ in 0..count.min(j.count) {
            let mut old = (j.random() * j.count as f32) as usize % j.count;
            for _ in 0..3 {
                let other = (j.random() * j.count as f32) as usize % j.count;
                if j.drop[other].age > j.drop[old].age {
                    old = other;
                }
            }
            j.count -= 1;
            j.drop[old] = j.drop[j.count];
        }
        j.count
    }
}

/// Air comes in around a place.
#[unsafe(no_mangle)]
pub extern "C" fn juice_blow(count: usize, x: f32, y: f32, wide: f32, size: f32) {
    unsafe {
        let j = &mut JUICE;
        for _ in 0..count {
            let (a, b, c) = (j.random(), j.random(), j.random());
            // The smallest one makes room.
            let mut n = 0;
            for i in 0..BUBBLES {
                if j.bubble[i].radius < j.bubble[n].radius {
                    n = i;
                }
            }
            j.bubble[n] = Bubble { x: x + wide * (a - 0.5), y: y + wide * (b - 0.5), radius: size * (0.4 + 0.6 * c * c), vy: 0.0 };
        }
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn juice_step(dt: f32, steps: u32) {
    // A step that is not above zero, or no number, is none. Everything else that is no number still shows.
    if !(dt > 0.0) {
        return;
    }
    unsafe {
        // Its front wall moves with the mouth.
        JUICE.carve();
        for _ in 0..steps {
            JUICE.step(dt / steps as f32);
        }
        JUICE.rise(dt);
    }
}

#[unsafe(no_mangle)]
pub extern "C" fn juice_show() {
    unsafe { JUICE.show() }
}
