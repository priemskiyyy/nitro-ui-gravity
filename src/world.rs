//! The simulation behind one fall.
//!
//! Callers speak in points, with y pointing down as on the screen. Rapier is tuned for objects measured in
//! metres, so the world converts at its edges and works in metres inside. Keeping y down inside too means
//! Rapier's angles turn the same way as UIKit's: a positive angle is clockwise on the screen.

use rapier2d::prelude::*;

/// How many points make a metre. A phone screen becomes about eight metres tall, so views fall like furniture
/// rather than like crumbs, which reads better at a glance.
const POINTS_PER_METRE: f32 = 100.0;

/// Gravity at full strength, in metres per second squared. It's twice Earth's, so a view crosses the screen in
/// under a second.
const GRAVITY: f32 = 2.0 * 9.81;

/// The time each step simulates. Steps are fixed, so a fall plays the same at 60 Hz and at 120 Hz.
const STEP: f32 = 1.0 / 120.0;

/// The most time one advance simulates: four steps. After a long frame the fall slows down for a moment
/// instead of taking ever more steps to catch up, which would make the next frame long too.
const MAX_ADVANCE: f32 = 4.0 * STEP;

/// How much the direction of gravity must change, in units of full gravity, before resting views wake up. The
/// phone's sensor jitters even on a table, and waking a pile for every jitter would keep it simulating forever.
const WAKE_THRESHOLD: f32 = 0.02;

/// How thick the walls are, in metres. A view would need to cover this in one step to pass through.
const WALL_THICKNESS: f32 = 10.0;

/// How far apart the spins views start with can be, in radians per second: from -0.75 to 0.75. Views side by side
/// that fall without turning look staged; a small spin, different for each, makes the pile look thrown.
const SPIN_RANGE: f32 = 1.5;

/// The fractional part of the golden ratio. Adding it over and over gives values spread evenly across `0..1`,
/// so neighbouring views get spins that differ, without randomness.
const GOLDEN_RATIO_FRACTION: f32 = 0.618_034;

/// How bouncy and how grippy views are: they bounce a little and slide only when tilted well past flat.
const RESTITUTION: f32 = 0.3;
const FRICTION: f32 = 0.6;

/// A rectangle in points, with its origin at the top left. C sees it as `GravityFrame`.
#[repr(C)]
#[derive(Clone, Copy, Debug)]
pub struct Rect {
    /// The left edge.
    pub x: f32,
    /// The top edge.
    pub y: f32,
    /// The width, finite and positive.
    pub width: f32,
    /// The height, finite and positive.
    pub height: f32,
}

/// Where a view has gone since the fall began: how far its centre moved, in points, and how far it turned, in
/// radians, clockwise. C sees it as `GravityPose`.
#[repr(C)]
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Pose {
    /// How far the centre moved to the right.
    pub x: f32,
    /// How far the centre moved down.
    pub y: f32,
    /// How far the view turned, clockwise.
    pub angle: f32,
}

/// Whether anything is still moving after an advance.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Motion {
    Moving,
    /// Every view has come to rest, so their poses won't change until gravity does.
    Resting,
}

/// One view's body, and where its centre started, in metres.
struct Body {
    handle: RigidBodyHandle,
    start: Vector,
}

/// The views of one fall, inside walls along the edges of the area they fall in.
pub struct World {
    physics: PhysicsWorld,
    bodies: Vec<Body>,
    /// Time the caller has advanced by that no step has simulated yet, always less than one step.
    unsimulated: f32,
    /// The direction gravity pulls in, in units of full gravity, as last applied.
    gravity: Vector,
}

impl World {
    /// Creates a world the size of `bounds`, with a body for each of `frames`, and gravity pulling straight down.
    ///
    /// # Panics
    ///
    /// If `bounds` or a frame has a size that isn't finite and positive, or a frame's origin isn't finite. The
    /// Swift side checks views before they get here, so this is a bug, not an input to recover from.
    pub fn new(width: f32, height: f32, frames: &[Rect]) -> Self {
        assert!(
            is_positive(width) && is_positive(height),
            "bounds must be finite and positive"
        );
        let mut physics = PhysicsWorld::new();
        physics.gravity = Vector::Y * GRAVITY;
        physics.integration_parameters.dt = STEP;
        add_walls(&mut physics, width / POINTS_PER_METRE, height / POINTS_PER_METRE);
        let bodies = frames
            .iter()
            .zip(spins())
            .map(|(frame, spin)| add_body(&mut physics, frame, spin))
            .collect();
        Self {
            physics,
            bodies,
            unsimulated: 0.0,
            gravity: Vector::Y,
        }
    }

    /// Points gravity in `direction`, in units of full gravity on the screen's axes, so `(0, 1)` is straight
    /// down. A change smaller than the sensor's jitter changes nothing.
    pub fn set_gravity(&mut self, direction: Vector) {
        assert!(direction.is_finite(), "gravity must be finite");
        if direction.distance(self.gravity) < WAKE_THRESHOLD {
            return;
        }
        self.gravity = direction;
        self.physics.gravity = direction * GRAVITY;
        self.physics.wake_up_all(true);
    }

    /// Simulates `seconds` more, in fixed steps, carrying any remainder over to the next advance.
    ///
    /// # Panics
    ///
    /// If `seconds` is negative or isn't finite.
    pub fn advance(&mut self, seconds: f32) -> Motion {
        assert!(seconds.is_finite() && seconds >= 0.0, "time must move forward");
        self.unsimulated = (self.unsimulated + seconds).min(MAX_ADVANCE);
        while self.unsimulated >= STEP {
            self.physics.step();
            self.unsimulated -= STEP;
        }
        self.motion()
    }

    /// Writes each view's pose into `poses`, in the order the frames were given.
    ///
    /// # Panics
    ///
    /// If `poses` doesn't have exactly one slot per view.
    pub fn write_poses(&self, poses: &mut [Pose]) {
        assert_eq!(poses.len(), self.bodies.len(), "one pose per view");
        for (pose, body) in poses.iter_mut().zip(&self.bodies) {
            let rigid_body = &self.physics.bodies[body.handle];
            let moved = (rigid_body.translation() - body.start) * POINTS_PER_METRE;
            *pose = Pose {
                x: moved.x,
                y: moved.y,
                angle: rigid_body.rotation().angle(),
            };
        }
    }

    fn motion(&self) -> Motion {
        let is_moving = self
            .bodies
            .iter()
            .any(|body| !self.physics.bodies[body.handle].is_sleeping());
        if is_moving {
            return Motion::Moving;
        }
        Motion::Resting
    }
}

fn is_positive(value: f32) -> bool {
    value.is_finite() && value > 0.0
}

/// Adds the four walls, just outside the area from `(0, 0)` to `(width, height)` in metres, as one fixed body.
fn add_walls(physics: &mut PhysicsWorld, width: f32, height: f32) {
    let walls = physics.insert_body(RigidBodyBuilder::fixed());
    let half = WALL_THICKNESS / 2.0;
    let across = ColliderBuilder::cuboid(width / 2.0 + WALL_THICKNESS, half);
    let along = ColliderBuilder::cuboid(half, height / 2.0 + WALL_THICKNESS);
    let sides = [
        across.clone().translation(Vector::new(width / 2.0, height + half)),
        across.translation(Vector::new(width / 2.0, -half)),
        along.clone().translation(Vector::new(-half, height / 2.0)),
        along.translation(Vector::new(width + half, height / 2.0)),
    ];
    for side in sides {
        physics.insert_collider(side.friction(FRICTION), Some(walls));
    }
}

/// Adds a box the size of `frame`, at its place, starting to spin at `spin` radians per second.
fn add_body(physics: &mut PhysicsWorld, frame: &Rect, spin: f32) -> Body {
    assert!(
        is_positive(frame.width) && is_positive(frame.height),
        "a view must have a size"
    );
    assert!(frame.x.is_finite() && frame.y.is_finite(), "a view must have a place");
    let start = Vector::new(frame.x + frame.width / 2.0, frame.y + frame.height / 2.0) / POINTS_PER_METRE;
    // Continuous collision detection stops a view flung hard from passing through another between two steps.
    let body = RigidBodyBuilder::dynamic()
        .translation(start)
        .angvel(spin)
        .ccd_enabled(true);
    let half_width = frame.width / 2.0 / POINTS_PER_METRE;
    let half_height = frame.height / 2.0 / POINTS_PER_METRE;
    let collider = ColliderBuilder::cuboid(half_width, half_height)
        .restitution(RESTITUTION)
        .friction(FRICTION);
    let (handle, _) = physics.insert(body, collider);
    Body { handle, start }
}

/// An endless run of spins, spread evenly across [`SPIN_RANGE`] around zero.
fn spins() -> impl Iterator<Item = f32> {
    std::iter::successors(Some(GOLDEN_RATIO_FRACTION), |phase| {
        Some((phase + GOLDEN_RATIO_FRACTION).fract())
    })
    .map(|phase| (phase - 0.5) * SPIN_RANGE)
}
