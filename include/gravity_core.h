// The C ABI of gravity_core, the Rust crate at the root of this repository. src/abi.rs documents each function,
// and its doc comments are the contract: keep the two in step.

#ifndef GRAVITY_CORE_H
#define GRAVITY_CORE_H

#include <stdbool.h>
#include <stddef.h>

// The Swift module that imports this header builds with C++ interoperability, which would otherwise expect
// C++-mangled names that Rust doesn't export.
#ifdef __cplusplus
extern "C" {
#endif

/// The physics of one fall, opaque to C.
typedef struct GravityWorld GravityWorld;

/// A view's frame when the fall begins, in points, with its origin at the top left.
typedef struct GravityFrame {
  float x;
  float y;
  float width;
  float height;
} GravityFrame;

/// Where a view has gone since the fall began: how far its centre moved, in points, and how far it turned, in
/// radians, clockwise.
typedef struct GravityPose {
  float x;
  float y;
  float angle;
} GravityPose;

/// Creates a world `width` by `height` points, with a body for each of the `count` frames at `frames`, and gravity
/// pulling straight down. Sizes must be finite and positive and origins finite, or the process aborts.
GravityWorld *_Nonnull gravity_world_create(float width, float height, const GravityFrame *_Nullable frames,
                                            size_t count);

/// Destroys a world. Don't use it afterwards.
void gravity_world_destroy(GravityWorld *_Nonnull world);

/// Points gravity along (x, y), in units of full gravity on the screen's axes: (0, 1) is straight down.
void gravity_world_set_gravity(GravityWorld *_Nonnull world, float x, float y);

/// Simulates `seconds` more, in fixed steps, and returns whether any view is still moving.
bool gravity_world_advance(GravityWorld *_Nonnull world, float seconds);

/// Writes each view's pose into `poses`, which has room for `count`, one per view, in the order of the frames.
void gravity_world_write_poses(const GravityWorld *_Nonnull world, GravityPose *_Nullable poses, size_t count);

#ifdef __cplusplus
}
#endif

#endif
