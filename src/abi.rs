//! The C functions the Swift module calls.
//!
//! A world is created once per fall with every view's frame, so no call crosses the boundary per view: each
//! frame, Swift sets gravity, advances, and reads all the poses back into one buffer it owns.

use std::slice;

use rapier2d::prelude::Vector;

use crate::throw::{THROW_SIZE, Throw};
use crate::world::{Edge, Motion, World};
pub use crate::world::{Impact as GravityImpact, Pose as GravityPose, Rect as GravityFrame};

/// The left edge of the screen, for `gravity_world_open_edge`.
pub const GRAVITY_EDGE_LEFT: u32 = 0;

/// The right edge of the screen, for `gravity_world_open_edge`.
pub const GRAVITY_EDGE_RIGHT: u32 = 1;

/// The top edge of the screen, for `gravity_world_open_edge`.
pub const GRAVITY_EDGE_TOP: u32 = 2;

/// The bottom edge of the screen, the floor, for `gravity_world_open_edge`.
pub const GRAVITY_EDGE_BOTTOM: u32 = 3;

/// How many bytes a throw takes, for `gravity_world_take_throw` and `gravity_world_catch`.
pub const GRAVITY_THROW_SIZE: usize = THROW_SIZE;

/// The physics of one fall. C sees it only through a pointer.
pub struct GravityWorld(World);

/// Creates a world `width` by `height` points, with a body for each of the `count` frames at `frames`, in the
/// same coordinates, and gravity pulling straight down.
///
/// Each body takes its frame's shape, with the corners rounded by the frame's corner radius. Every size must be
/// finite and positive, every origin finite, and every corner radius finite and 0 or more, or the process aborts.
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

/// Throws every view up into the air, each at its own speed and a little to one side.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_toss(world: *mut GravityWorld) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.toss();
}

/// Puts a black hole at `(x, y)`, in points, or moves it there: every view swirls towards it and gathers around it
/// until `gravity_world_stop_attracting`. A point that isn't finite aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_attract(world: *mut GravityWorld, x: f32, y: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.attract(Vector::new(x, y));
}

/// Takes the black hole away, and the views fall again. Without one, it does nothing.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_stop_attracting(world: *mut GravityWorld) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.stop_attracting();
}

/// Pins the view at `index` where the point `(x, y)`, in points, is now: it swings round the pin and hangs from it
/// until `gravity_world_unpin`. A view pinned already gets another pin, and pinned at two points, it holds still. An
/// index past the last view, or a point that isn't finite, aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_pin(world: *mut GravityWorld, index: usize, x: f32, y: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.pin(index, Vector::new(x, y));
}

/// Takes every pin out of the view at `index`, and every joint between it and another view, so it falls free. A view
/// without either stays as it is. An index past the last view aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_unpin(world: *mut GravityWorld, index: usize) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.unpin(index);
}

/// Joins the views at `first` and `second` where the point `(x, y)`, in points, is now, like a hinge: each swings
/// round it with the other, as links of a chain do, and the two no longer collide. Joined at two points, they hold
/// together as one. `gravity_world_unpin` on either takes the joint out. An index past the last view, the same view
/// twice, or a point that isn't finite aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_join(world: *mut GravityWorld, first: usize, second: usize, x: f32, y: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.join(first, second, Vector::new(x, y));
}

/// Sets how heavy the view at `index` is for its size, as a share of the usual: every view starts at 1. An index past
/// the last view, or a density that isn't finite and more than 0, aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_set_density(world: *mut GravityWorld, index: usize, density: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.set_density(index, density);
}

/// Stops every view where it is, without speed or spin, so a stack laid out to stand stands until something knocks
/// it.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_steady(world: *mut GravityWorld) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.steady();
}

/// Puts the view at `index` in a sling where it is now: it stays there until a finger pulls it back and lets go, and
/// then it flies off the other way. A view in the sling already falls out of it. An index past the last view aborts
/// the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_sling(world: *mut GravityWorld, index: usize) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.sling(index);
}

/// Whether a view is in the sling, waiting to be thrown.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing may change it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_is_sling_loaded(world: *const GravityWorld) -> bool {
    // SAFETY: the caller promises a live world that nothing changes during the call.
    let GravityWorld(world) = unsafe { &*world };
    world.is_sling_loaded()
}

/// Sets how fast time passes in the world, as a share of real time: 0.25 is a quarter speed, and 1 real time. A
/// scale that isn't more than 0 and at most 1 aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_set_time_scale(world: *mut GravityWorld, scale: f32) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.set_time_scale(scale);
}

/// The hardest impact in the last advance: the change of speed it caused, in points per second, and the index of
/// the view it hit, in the order views were given. Its speed is 0 if nothing hit anything hard enough to feel.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing may change it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_impact(world: *const GravityWorld) -> GravityImpact {
    // SAFETY: the caller promises a live world that nothing changes during the call.
    let GravityWorld(world) = unsafe { &*world };
    world.impact()
}

/// Simulates `seconds` more, in fixed steps, and returns whether any view is still moving. Once none is, the
/// poses stay the same until the pull changes, a finger grabs a view, or something blasts, tosses or attracts.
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

/// Opens the wall along `edge`, one of the `GRAVITY_EDGE_` constants, onto another phone's screen, which starts `gap`
/// centimetres beyond it. `points_per_centimetre` is this screen's, so throws carry real lengths and speeds. Each edge
/// can open once, onto a phone of its own.
///
/// A view whose centre then goes out through the edge, moving out, is thrown: `gravity_world_take_throw` gives the
/// throw to send, and the view flies straight on until it's off the screen, then waits beyond it until
/// `gravity_world_catch` brings it back. A view whose centre is off the screen when an edge opens waits the same way.
/// Any other edge, an edge already open, a scale that isn't finite and more than 0, or a gap that's negative or isn't
/// finite aborts the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_open_edge(
    world: *mut GravityWorld,
    edge: u32,
    points_per_centimetre: f32,
    gap: f32,
) {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    world.open_edge(edge_named(edge), points_per_centimetre, gap);
}

/// Takes the oldest throw not taken yet, writes the edge it went out through to `edge` and its `GRAVITY_THROW_SIZE`
/// bytes to `bytes`, and returns whether there was one: the bytes to send to the phone beyond that edge. Without one,
/// `edge` and `bytes` are left as they are.
///
/// The bytes are the wire format every phone shares: `GTH2`, then the view's index and the fall's number of views as
/// unsigned 32-bit integers, then as 32-bit floats where its centre went out along the edge and how fast it was going
/// out, in centimetres and centimetres a second, how fast it was moving along the edge, how far it had turned and how
/// fast it was turning, in radians, clockwise. Everything is little-endian. Along a side edge is up from the bottom,
/// and along the top or the bottom is right from the middle.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call. `edge` must point to
/// room for an edge, and `bytes` to room for `GRAVITY_THROW_SIZE` bytes, that nothing else uses.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_take_throw(world: *mut GravityWorld, edge: *mut u32, bytes: *mut u8) -> bool {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    let Some((through, throw)) = world.take_throw() else {
        return false;
    };
    // SAFETY: the caller promises room for an edge at `edge`.
    unsafe { edge.write(number_of(through)) };
    // SAFETY: the caller promises room for `GRAVITY_THROW_SIZE` bytes at `bytes`, and bytes need no alignment.
    let bytes = unsafe { &mut *bytes.cast::<[u8; THROW_SIZE]>() };
    *bytes = throw.to_bytes();
    true
}

/// Catches the throw in the `GRAVITY_THROW_SIZE` bytes at `bytes`, from the phone beyond `edge`: the view comes in
/// through that edge where its centre left the other screen, at the same place along it and as fast, in centimetres.
/// Returns whether it was caught: bytes that aren't a throw, and a throw from a fall of a different number of views,
/// are left alone, as is any throw through an edge that isn't open. Any edge but the `GRAVITY_EDGE_` constants aborts
/// the process.
///
/// # Safety
///
/// `world` must come from `gravity_world_create`, and nothing else may use it during the call. `bytes` must point to
/// `GRAVITY_THROW_SIZE` bytes.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn gravity_world_catch(world: *mut GravityWorld, edge: u32, bytes: *const u8) -> bool {
    // SAFETY: the caller promises a live world that only this call uses.
    let GravityWorld(world) = unsafe { &mut *world };
    // SAFETY: the caller promises `GRAVITY_THROW_SIZE` bytes at `bytes`, and bytes need no alignment.
    let bytes = unsafe { &*bytes.cast::<[u8; THROW_SIZE]>() };
    let edge = edge_named(edge);
    Throw::from_bytes(bytes).is_some_and(|throw| world.catch(edge, &throw))
}

/// The edge a `GRAVITY_EDGE_` constant names. Anything else is a bug in the caller, so it panics.
fn edge_named(edge: u32) -> Edge {
    match edge {
        GRAVITY_EDGE_LEFT => Edge::Left,
        GRAVITY_EDGE_RIGHT => Edge::Right,
        GRAVITY_EDGE_TOP => Edge::Top,
        GRAVITY_EDGE_BOTTOM => Edge::Bottom,
        _ => panic!("an edge is one of the GRAVITY_EDGE_ constants"),
    }
}

/// The `GRAVITY_EDGE_` constant that names `edge`.
fn number_of(edge: Edge) -> u32 {
    match edge {
        Edge::Left => GRAVITY_EDGE_LEFT,
        Edge::Right => GRAVITY_EDGE_RIGHT,
        Edge::Top => GRAVITY_EDGE_TOP,
        Edge::Bottom => GRAVITY_EDGE_BOTTOM,
    }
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
