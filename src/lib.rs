//! Rapier physics for NitroUI views.
//!
//! A [`GravityWorld`] holds one box for each view that falls, walls along the screen's edges, and gravity that
//! follows the phone. The Swift side creates it with the views' frames, advances it once a frame, and reads back
//! where each view has gone, all through the C functions in [`abi`].

mod abi;
mod throw;
mod world;

pub use abi::*;
