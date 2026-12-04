//! The C functions the Swift module calls.
//!
//! A world is created once per fall with every view's frame, so no call crosses the boundary per view: each
//! frame, Swift sets gravity, advances, and reads all the poses back into one buffer it owns.

use std::slice;

use rapier2d::prelude::Vector;

use crate::world::{Motion, World};
pub use crate::world::{Pose as GravityPose, Rect as GravityFrame};

/// The physics of one fall. C sees it only through a pointer.
pub struct GravityWorld(World);

/// Creates a world `width` by `height` points, with a body for each of the `count` frames at `frames`, in the
/// same coordinates, and gravity pulling straight down.
///
/// Every size must be finite and positive, and every origin finite, or the process aborts.
///
/// # Safety
///
/// `frames` must point to `count` frames, unless `count` is 0. Destroy the world with `gravity_world_destroy`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_create(
    width: f32,
    height: f32,
    frames: *const GravityFrame,
    count: usize,
) -> *mut GravityWorld {
    // SAFETY: the caller promises `frames` points to `count` frames.
    let frames = unsafe { slice_or_empty(frames, count) };
    Box::into_raw(Box::new(GravityWorld(World::new(width, height, frames))))
}

/// Destroys a world.
///
/// # Safety
///
/// `world` must come from `gravity_world_create` and not be used again.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_destroy(world: *mut GravityWorld) {
    // SAFETY: the caller promises the world came from `gravity_world_create` and gives up its pointer.
    drop(unsafe { Box::from_raw(world) });
}

/// Points gravity along `(x, y)`, in units of full gravity on the screen's axes: `(0, 1)` is straight down and
/// `(-1, 0)` is to the left. A change smaller than the phone's sensor jitter changes nothing.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_set_gravity(world: *mut GravityWorld, x: f32, y: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.set_gravity(Vector::new(x, y));
}

/// Sets how strongly gravity pulls, as a share of its usual strength: 0 lets views float, and 0.17 is the Moon's.
/// A negative or infinite scale aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_set_gravity_scale(world: *mut GravityWorld, scale: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.set_gravity_scale(scale);
}

/// Sets the pull of the phone's own motion along `(x, y)`, in units of full gravity on the screen's axes: the
/// phone's acceleration, turned around, since moving the phone one way throws the views the other. A hand's tremor
/// is too small to count.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_set_jolt(world: *mut GravityWorld, x: f32, y: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.set_jolt(Vector::new(x, y));
}

/// Sets the share of its speed a view keeps when it bounces, from 0 to 1. Anything else aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_set_bounciness(world: *mut GravityWorld, bounciness: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.set_bounciness(bounciness);
}

/// Adds a body for each of the `count` frames at `frames`, falling from where it is. Their poses come after those
/// of the views already here.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call. `frames` must point
/// to `count` frames, unless `count` is 0.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_add(world: *mut GravityWorld, frames: *const GravityFrame, count: usize) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    // SAFETY: the caller promises `frames` points to `count` frames.
    let frames = unsafe { slice_or_empty(frames, count) };
    world.add(frames);
}

/// Holds the view at `index`, in the order views were given, by the point `(x, y)`, in points. A view held
/// elsewhere is let go first. An index past the last view aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_grab(world: *mut GravityWorld, index: usize, x: f32, y: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.grab(index, Vector::new(x, y));
}

/// Moves the finger holding a view to `(x, y)`, in points. Without a view held, it does nothing.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_drag(world: *mut GravityWorld, x: f32, y: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.drag(Vector::new(x, y));
}

/// Lets go of the view held, which keeps the speed it had, so a quick drag throws it.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_release(world: *mut GravityWorld) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.release();
}

/// Pushes every view away from `(x, y)`, in points, harder the nearer it is.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_blast(world: *mut GravityWorld, x: f32, y: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.blast(Vector::new(x, y));
}

/// How hard the hardest impact in the last advance was, as the change of speed it caused, in points per second,
/// or 0 if nothing hit anything hard enough to feel.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing may change it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_impact(world: *const GravityWorld) -> f32 {
    // SAFETY: the caller promises a live world that nothing changes during the call.
    let GravityWorld(world) = unsafe { &*world };
    world.impact()
}

/// Simulates `seconds` more, in fixed steps, and returns whether any view is still moving. Once none is, the
/// poses stay the same until the pull changes, a finger grabs a view or something blasts.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_advance(world: *mut GravityWorld, seconds: f32) -> bool {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    match world.advance(seconds) {
        Motion::Moving => true,
        Motion::Resting => false,
    }
}

/// Writes each view's pose into `poses`, in the order the frames were given.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing may change it during the call. `poses` must point
/// to room for as many poses as the world has views, and `count` must be that number.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_write_poses(world: *const GravityWorld, poses: *mut GravityPose, count: usize) {
    // SAFETY: the caller promises a live world that nothing changes during the call.
    let GravityWorld(world) = unsafe { &*world };
    // SAFETY: the caller promises room for `count` poses at `poses`.
    let poses = unsafe { slice_or_empty_mut(poses, count) };
    world.write_poses(poses);
}

/// The `count` values at `pointer`, or none. A slice needs a non-null pointer even when it's empty, and C callers
/// may pass null with no values.
///
/// # Safety
///
/// `pointer` must point to `count` values, unless `count` is 0.
unsafe fn slice_or_empty<'a, T>(pointer: *const T, count: usize) -> &'a [T] {
    if count == 0 {
        return &[];
    }
    // SAFETY: the caller promises `count` values at `pointer`.
    unsafe { slice::from_raw_parts(pointer, count) }
}

/// Like [`slice_or_empty`], for writing.
///
/// # Safety
///
/// `pointer` must point to room for `count` values, unless `count` is 0, and nothing else may use them.
unsafe fn slice_or_empty_mut<'a, T>(pointer: *mut T, count: usize) -> &'a mut [T] {
    if count == 0 {
        return &mut [];
    }
    // SAFETY: the caller promises room for `count` values at `pointer` that nothing else uses.
    unsafe { slice::from_raw_parts_mut(pointer, count) }
}
