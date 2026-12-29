//! What is soft in the creatures: their flesh, which hangs on a spine that swims (`flesh.rs`), and the juice in your belly (`juice.rs`).
#![no_std]
#![allow(static_mut_refs)]

mod cells;
mod flesh;
mod juice;
mod lane;

#[panic_handler]
fn panic(_: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable()
}
