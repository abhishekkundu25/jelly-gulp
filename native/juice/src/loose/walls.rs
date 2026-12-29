//! What juice runs along: the bodies in the water, as balls in rows.

use super::world::*;
use crate::lane::V;

pub const MOST_BALLS: usize = 96;

#[repr(C)]
#[derive(Clone, Copy)]
pub struct Ball {
    pub place: [f32; 3],
    pub radius: f32,
    pub speed: [f32; 3],
    /// Not 0 if the next one belongs to the same body, and the room between them is filled.
    pub joined: f32,
}

pub struct Walls {
    pub balls: [Ball; MOST_BALLS],
    pub count: usize,
}

/// Fills the fourth lane.
#[inline(always)]
pub fn with(v: V, w: f32) -> V {
    V(core::arch::wasm32::f32x4_replace_lane::<3>(v.0, w))
}

#[inline(always)]
fn vector(a: &[f32; 3]) -> V {
    V::new(a[0], a[1], a[2])
}

impl Walls {
    /// The nearest of them next to a place, for a moment `left` seconds before they are where they are now.
    pub fn near(&self, x: V, left: f32) -> Wall {
        let mut wall = Wall { plane: V::ZERO, speed: V::ZERO };
        let mut nearest = REACH;
        for (i, ball) in self.balls[..self.count].iter().enumerate() {
            let speed = vector(&ball.speed);
            let here = x + speed * left;
            let mut middle = vector(&ball.place);
            let mut radius = ball.radius;
            if ball.joined != 0.0 && i + 1 < self.count {
                let next = &self.balls[i + 1];
                let way = vector(&next.place) - middle;
                let part = ((here - middle).dot(way) / way.dot(way).max(1e-6)).clamp(0.0, 1.0);
                middle += way * part;
                radius += (next.radius - radius) * part;
            }
            let out = here - middle;
            let far = out.length().max(1e-5);
            // Deep inside it is drawn before the body, and need not come out.
            if far - radius < nearest && far > 0.55 * radius {
                nearest = far - radius;
                let normal = out * (1.0 / far);
                wall = Wall { plane: with(normal, normal.dot(x) - nearest), speed };
            }
        }
        wall
    }
}
