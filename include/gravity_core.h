// The C ABI of gravity_core, the Rust crate at the root of this repository. src/abi.rs documents each function,
// and its doc comments are the contract: keep the two in step.

#ifndef GRAVITY_CORE_H
#define GRAVITY_CORE_H

#include <stdbool.h>
#include <stddef.h>
#include <stdint.h>

// The Swift module that imports this header builds with C++ interoperability, which would otherwise expect
// C++-mangled names that Rust doesn't export.
#ifdef __cplusplus
extern "C" {
#endif

/// The edges of the screen that can open onto another phone's, for `gravity_world_open_edge`.
#define GRAVITY_EDGE_LEFT 0u
#define GRAVITY_EDGE_RIGHT 1u
#define GRAVITY_EDGE_TOP 2u
#define GRAVITY_EDGE_BOTTOM 3u

/// How many bytes a throw takes, for `gravity_world_take_throw` and `gravity_world_catch`.
#define GRAVITY_THROW_SIZE 32

/// The physics of one fall, opaque to C.
typedef struct GravityWorld GravityWorld;

/// A view's frame when the fall begins, in points, with its origin at the top left, and the radius of its corners:
/// 0 for square ones. A radius past half the shorter side counts as half of it.
typedef struct GravityFrame {
  float x;
  float y;
  float width;
  float height;
  float corner_radius;
} GravityFrame;

/// Where a view has gone since the fall began: how far its centre moved, in points, and how far it turned, in
/// radians, clockwise.
typedef struct GravityPose {
  float x;
  float y;
  float angle;
} GravityPose;

/// The hardest impact in an advance: the change of speed it caused, in points per second, or 0 if nothing hit
/// anything hard enough to feel, and the index of the view it hit, which means nothing when the speed is 0.
typedef struct GravityImpact {
  float speed;
  size_t index;
} GravityImpact;

/// Creates a world `width` by `height` points, with a body for each of the `count` frames at `frames`, and gravity
/// pulling straight down. Each body takes its frame's shape, with rounded corners. Sizes must be finite and positive,
/// origins finite, and corner radii finite and 0 or more, or the process aborts.
GravityWorld *_Nonnull gravity_world_create(float width, float height, const GravityFrame *_Nullable frames,
                                            size_t count);

/// Destroys a world. Don't use it afterwards.
void gravity_world_destroy(GravityWorld *_Nonnull world);

/// Points gravity along (x, y), in units of full gravity on the screen's axes: (0, 1) is straight down.
void gravity_world_set_gravity(GravityWorld *_Nonnull world, float x, float y);

/// Sets how strongly gravity pulls, as a share of its usual strength: 0 floats, and 0.17 is the Moon's.
void gravity_world_set_gravity_scale(GravityWorld *_Nonnull world, float scale);

/// Sets the pull of the phone's own motion, in units of full gravity on the screen's axes: its acceleration,
/// turned around. A hand's tremor is too small to count.
void gravity_world_set_jolt(GravityWorld *_Nonnull world, float x, float y);

/// Sets the share of its speed a view keeps when it bounces, from 0 to 1.
void gravity_world_set_bounciness(GravityWorld *_Nonnull world, float bounciness);

/// Adds a body for each of the `count` frames, falling from where it is. Their poses come after the others'.
void gravity_world_add(GravityWorld *_Nonnull world, const GravityFrame *_Nullable frames, size_t count);

/// Holds the view at `index` by the point (x, y), in points, letting go of any other.
void gravity_world_grab(GravityWorld *_Nonnull world, size_t index, float x, float y);

/// Moves the finger holding a view to (x, y), in points.
void gravity_world_drag(GravityWorld *_Nonnull world, float x, float y);

/// Lets go of the view held, which keeps its speed.
void gravity_world_release(GravityWorld *_Nonnull world);

/// Pushes every view away from (x, y), in points, harder the nearer it is.
void gravity_world_blast(GravityWorld *_Nonnull world, float x, float y);

/// Throws every view up into the air, each at its own speed and a little to one side.
void gravity_world_toss(GravityWorld *_Nonnull world);

/// Puts a black hole at (x, y), in points, or moves it there: every view swirls towards it until it's taken away.
void gravity_world_attract(GravityWorld *_Nonnull world, float x, float y);

/// Takes the black hole away, and the views fall again.
void gravity_world_stop_attracting(GravityWorld *_Nonnull world);

/// Pins the view at `index` where the point (x, y), in points, is now, so it swings round the pin and hangs from it.
/// A view pinned already gets another pin, and pinned at two points, it holds still.
void gravity_world_pin(GravityWorld *_Nonnull world, size_t index, float x, float y);

/// Takes every pin out of the view at `index`, and every joint between it and another view, so it falls free. A view
/// without either stays as it is.
void gravity_world_unpin(GravityWorld *_Nonnull world, size_t index);

/// Joins the views at `first` and `second` where the point (x, y), in points, is now, like a hinge: each swings round
/// it with the other, and the two no longer collide. Joined at two points, they hold together as one. The views must
/// differ.
void gravity_world_join(GravityWorld *_Nonnull world, size_t first, size_t second, float x, float y);

/// Stops every view where it is, without speed or spin, so a stack laid out to stand stands until something knocks it.
void gravity_world_steady(GravityWorld *_Nonnull world);

/// Puts the view at `index` in the sling where it is now: it stays there until a finger pulls it back and lets go, and
/// then it flies off the other way, faster the further it was pulled. A view in the sling already falls out of it.
void gravity_world_sling(GravityWorld *_Nonnull world, size_t index);

/// Whether a view is in the sling, waiting to be thrown.
bool gravity_world_is_sling_loaded(const GravityWorld *_Nonnull world);

/// Sets how heavy the view at `index` is for its size, as a share of the usual: every view starts at 1. The density
/// must be finite and more than 0.
void gravity_world_set_density(GravityWorld *_Nonnull world, size_t index, float density);

/// Sets how fast time passes in the world, as a share of real time, more than 0 and at most 1, or the process aborts.
void gravity_world_set_time_scale(GravityWorld *_Nonnull world, float scale);

/// The hardest impact in the last advance, and the view it hit.
GravityImpact gravity_world_impact(const GravityWorld *_Nonnull world);

/// Simulates `seconds` more, in fixed steps, and returns whether any view is still moving.
bool gravity_world_advance(GravityWorld *_Nonnull world, float seconds);

/// Writes each view's pose into `poses`, which has room for `count`, one per view, in the order of the frames.
void gravity_world_write_poses(const GravityWorld *_Nonnull world, GravityPose *_Nullable poses, size_t count);

/// Opens the wall along `edge`, one of the `GRAVITY_EDGE_` constants, onto another phone's screen, which starts `gap`
/// centimetres beyond it, on this screen of `points_per_centimetre`. Each edge opens once. A view whose centre then goes
/// out through it, moving out, is thrown, and a view off the screen when an edge opens waits, out of the world, until
/// it's caught.
void gravity_world_open_edge(GravityWorld *_Nonnull world, uint32_t edge, float points_per_centimetre, float gap);

/// Takes the oldest throw not taken yet, writes the edge it went out through to `edge` and its `GRAVITY_THROW_SIZE`
/// bytes to `bytes`, and returns whether there was one: the bytes to send to the phone beyond that edge.
bool gravity_world_take_throw(GravityWorld *_Nonnull world, uint32_t *_Nonnull edge, uint8_t *_Nonnull bytes);

/// Catches the throw in the `GRAVITY_THROW_SIZE` bytes at `bytes`, from the phone beyond `edge`: the view comes in
/// through that edge where it left the other screen, as fast in centimetres. Returns whether it was caught.
bool gravity_world_catch(GravityWorld *_Nonnull world, uint32_t edge, const uint8_t *_Nonnull bytes);

#ifdef __cplusplus
}
#endif

#endif
