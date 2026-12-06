//! The simulation behind one fall.
//!
//! Callers speak in points, with y pointing down as on the screen. Rapier is tuned for objects measured in
//! metres, so the world converts at its edges and works in metres inside. Keeping y down inside too means
//! Rapier's angles turn the same way as UIKit's: a positive angle is clockwise on the screen.
//!
//! What pulls the views is the phone's gravity, scaled, plus the phone's own motion: shaking the phone throws the
//! views about as it would throw things in a box. A finger can hold one view at a time, by a spring between the
//! finger and the point it touched. A view can also hang from a pin, like a shelf from one screw, and a view pinned at
//! two points holds still, like a shelf on two. Two views can be joined at a point, like links of a chain, and a view
//! can be denser than the rest, so it shoves them aside. One view at a time can sit in a sling, which throws it when a
//! finger pulls it back and lets go.
//!
//! A body takes its view's shape: a rectangle with the view's corners rounded, which is a ball for a round view
//! and a capsule for a pill.
//!
//! Each wall can open onto another phone's screen beside this one, above it or below it. A view whose centre goes out
//! through an open wall is thrown there: it leaves a [`Throw`] for the caller to send, flies on until it's off the
//! screen, and then waits out of the world until a phone throws it back. With the floor open, views fall through it
//! onto the phone below, as if the two screens were one.

use std::collections::VecDeque;

use rapier2d::prelude::*;

use crate::throw::Throw;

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

/// How much the pull must change, in units of full gravity, before resting views wake up. The phone's sensor
/// jitters even on a table, and waking a pile for every jitter would keep it simulating forever.
const WAKE_THRESHOLD: f32 = 0.02;

/// How much of the phone's own motion goes unfelt, in units of gravity. A hand holding the phone trembles by a few
/// hundredths of a g, which would keep a resting pile awake for as long as it's held.
const TREMOR: f32 = 0.1;

/// The strongest pull, in units of full gravity. A hard shake reads past 8 g, which would fling views faster than
/// anyone could follow them.
const MAX_PULL: f32 = 4.0;

/// How thick the walls are, in metres. A view would need to cover this in one step to pass through.
const WALL_THICKNESS: f32 = 10.0;

/// How far apart the spins views start with can be, in radians per second: from -0.75 to 0.75. Views side by side
/// that fall without turning look staged; a small spin, different for each, makes the pile look thrown.
const SPIN_RANGE: f32 = 1.5;

/// The fractional part of the golden ratio. Adding it over and over gives values spread evenly across `0..1`,
/// so neighbouring views get spins that differ, without randomness.
const GOLDEN_RATIO_FRACTION: f32 = 0.618_034;

/// How bouncy views are until told otherwise: they bounce a little. Bounciness is the share of its speed a view
/// keeps when it bounces.
const DEFAULT_BOUNCINESS: f32 = 0.25;

/// How grippy views are: they slide only when tilted well past flat.
const FRICTION: f32 = 0.6;

/// How stiffly a held view follows the finger, as the angular frequency of the spring between them, in radians
/// per second. A held view sags below the finger by gravity over its square: 5 points at 20.
const GRAB_STIFFNESS: f32 = 20.0;

/// How quickly a held view stops turning, so it hangs from the finger instead of swinging round it.
const GRAB_ANGULAR_DAMPING: f32 = 6.0;

/// The fastest a view moves, in metres per second: across the screen in about a quarter of a second. A fling can
/// ask for more, but no one could see it.
const MAX_SPEED: f32 = 30.0;

/// The slowest a thrown view goes out through the open edge and in on the other phone, in metres per second: about 3
/// centimetres a second on a phone. A view pushed out more slowly would stop on the floor beyond the edge, out of
/// sight of both screens.
const MIN_THROW_SPEED: f32 = 2.0;

/// The speed a blast gives a view at its centre, in metres per second, and how far away, in metres, it gives half.
const BLAST_SPEED: f32 = 14.0;
const BLAST_RADIUS: f32 = 2.5;

/// The fastest a toss throws a view up, in metres per second: about 90 points into the air. The slowest goes half
/// as fast, so the views fly apart and tumble into each other.
const TOSS_SPEED: f32 = 6.0;

/// The fastest a toss throws a view to the side, in metres per second, either way.
const TOSS_SIDEWAYS: f32 = 1.5;

/// How hard a black hole pulls, in metres per second squared: three times full gravity, so views fly to it from
/// anywhere on the screen, even straight up.
const BLACK_HOLE_PULL: f32 = 3.0 * GRAVITY;

/// How far from a black hole, in metres, its pull starts to weaken, down to nothing at its centre. Views pulled
/// at full strength right to the centre would shoot through it and back, and never settle.
const BLACK_HOLE_CORE: f32 = 0.6;

/// How much of its pull a black hole turns sideways, clockwise, so views swirl in rather than fall straight.
const BLACK_HOLE_SWIRL: f32 = 0.3;

/// How quickly views lose speed near a black hole, as a share of their speed each second. Against this swirl, it
/// makes views spiral in and circle ever closer; with less, they'd orbit in a wide ring, and with a stronger swirl
/// they'd spiral out.
const BLACK_HOLE_DRAG: f32 = 4.0;

/// How closely, in points, a corner's radius must match half a side for that side to count as round from end to
/// end. Layout rounds sizes to the pixel, so a circle's radius can miss half its width by a fraction of a point.
const ROUND_TOLERANCE: f32 = 0.5;

/// How hard a pin or a joint resists turning, as the damping of a motor that holds the turn at nothing: the larger,
/// the stiffer. At this, a view swings past hanging once and comes to rest in about two seconds, as a shelf hanging
/// from one screw would, instead of swinging for ever.
const HINGE_FRICTION: f32 = 10.0;

/// How fast a sling throws a view, in metres per second for each metre it was pulled back: pulled back a metre and a
/// half, about the height of a card, a view leaves at 18 metres a second.
const SLING_STRENGTH: f32 = 12.0;

/// How far a view must be pulled back from where it sat in the sling to be thrown, in metres. Let go any closer, it
/// goes back into the sling, so a tap or a nudge doesn't fire it.
const SLING_SLACK: f32 = 0.2;

/// The smallest change of speed in one step, in metres per second, that counts as an impact. A view resting on
/// another changes speed by a few centimetres per second each step, as gravity and the contact take turns.
const IMPACT_THRESHOLD: f32 = 1.0;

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
    /// The radius of every corner, finite and not negative: 0 for square corners. A radius past half the shorter
    /// side counts as half of it, which rounds that side from end to end.
    pub corner_radius: f32,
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

/// The hardest impact in an advance: how hard it was, and which view it hit. C sees it as `GravityImpact`.
#[repr(C)]
#[derive(Clone, Copy, Debug, Default, PartialEq)]
pub struct Impact {
    /// The change of speed it caused, in points per second, or 0 if nothing hit anything hard enough to feel.
    pub speed: f32,
    /// The view it hit, in the order views were given. It means nothing when `speed` is 0.
    pub index: usize,
}

/// An edge of the screen, which can open onto another phone's.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Edge {
    Left,
    Right,
    Top,
    Bottom,
}

impl Edge {
    /// The way out through the edge, with y down.
    fn outward(self) -> Vector {
        match self {
            Self::Left => Vector::NEG_X,
            Self::Right => Vector::X,
            Self::Top => Vector::NEG_Y,
            Self::Bottom => Vector::Y,
        }
    }

    /// The way a throw measures along the edge: up a side edge, right along the top or the bottom.
    fn along(self) -> Vector {
        match self {
            Self::Left | Self::Right => Vector::NEG_Y,
            Self::Top | Self::Bottom => Vector::X,
        }
    }

    /// Where the edge is among a world's openings.
    fn index(self) -> usize {
        match self {
            Self::Left => 0,
            Self::Right => 1,
            Self::Top => 2,
            Self::Bottom => 3,
        }
    }
}

/// Whether anything is still moving after an advance.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Motion {
    Moving,
    /// Every view has come to rest, so their poses won't change until gravity does.
    Resting,
}

/// One view's body and collider, where its centre started, in metres, and whether it's on this phone.
struct Body {
    handle: RigidBodyHandle,
    collider: ColliderHandle,
    start: Vector,
    presence: Presence,
}

/// Where a view is, as far as throws go.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Presence {
    /// In this world, as every view is until an edge opens.
    Here,
    /// Thrown to another phone through an edge: it flies straight on, through everything, until it's off the screen, so
    /// the part of it still on this screen follows the part already on the other.
    Leaving(Edge),
    /// On the other phone, or waiting for it: out of the world, and drawn where it went, off the screen.
    Away,
}

/// The walls along the edges, each of which can open onto another phone's screen.
struct Walls {
    left: ColliderHandle,
    right: ColliderHandle,
    top: ColliderHandle,
    bottom: ColliderHandle,
}

impl Walls {
    fn along(&self, edge: Edge) -> ColliderHandle {
        match edge {
            Edge::Left => self.left,
            Edge::Right => self.right,
            Edge::Top => self.top,
            Edge::Bottom => self.bottom,
        }
    }
}

/// An edge open onto another phone's screen, and what turns this screen's lengths into real ones.
#[derive(Clone, Copy)]
struct Opening {
    edge: Edge,
    /// Where a throw measures from along the edge, in metres: the bottom of a side edge, or the middle of the top or
    /// the bottom.
    origin: Vector,
    /// How many of this screen's points make a centimetre.
    points_per_centimetre: f32,
    /// How far the other screen starts beyond this one's edge, in centimetres.
    gap: f32,
}

impl Opening {
    /// How far `point`, in metres, is out beyond the edge: below 0 while it's inside.
    fn beyond(self, point: Vector) -> f32 {
        (point - self.origin).dot(self.edge.outward())
    }

    /// How far along the edge `point` is, in metres, from where a throw measures.
    fn along(self, point: Vector) -> f32 {
        (point - self.origin).dot(self.edge.along())
    }

    fn to_centimetres(self, metres: f32) -> f32 {
        metres * POINTS_PER_METRE / self.points_per_centimetre
    }

    fn to_metres(self, centimetres: f32) -> f32 {
        centimetres * self.points_per_centimetre / POINTS_PER_METRE
    }
}

/// A view a finger holds: the point it touched, in the body's own coordinates, and where the finger is now, in
/// metres.
struct Grab {
    body: RigidBodyHandle,
    anchor: Vector,
    finger: Vector,
}

/// The view in the sling: where its centre sat, in metres, and the pin holding it there, which comes out while a finger
/// pulls the view back.
struct Sling {
    body: RigidBodyHandle,
    rest: Vector,
    pin: Option<ImpulseJointHandle>,
}

/// The views of one fall, inside walls along the edges of the area they fall in.
pub struct World {
    physics: PhysicsWorld,
    /// The fixed body the walls belong to, which pins join views to.
    walls: RigidBodyHandle,
    /// The walls' own colliders, which come out as their edges open.
    edge_walls: Walls,
    /// The size of the area the views fall in, in metres.
    width: f32,
    height: f32,
    bodies: Vec<Body>,
    /// Time the caller has advanced by that no step has simulated yet, always less than one step.
    unsimulated: f32,
    /// The direction of the phone's gravity, in units of full gravity.
    gravity: Vector,
    /// How strongly gravity pulls, as a share of its usual strength.
    gravity_scale: f32,
    /// The pull the phone's own motion adds, in units of full gravity, with the hand's tremor taken out.
    jolt: Vector,
    /// The pull as last applied, in units of full gravity.
    pull: Vector,
    bounciness: f32,
    /// How fast simulated time passes, as a share of real time.
    time_scale: f32,
    grab: Option<Grab>,
    sling: Option<Sling>,
    /// Where a black hole is pulling views to, in metres, if anywhere.
    black_hole: Option<Vector>,
    /// Each body's velocity before a step. It's kept between steps, so measuring impacts allocates nothing.
    velocities: Vec<Vector>,
    /// The hardest impact since the last advance began, as a change of speed in one step, in metres per second,
    /// and the index of the view it hit.
    impact: f32,
    impact_index: usize,
    /// The edges open onto other phones, in the order of [`Edge::index`].
    openings: [Option<Opening>; 4],
    /// The views thrown to other phones that the caller hasn't taken yet, oldest first, with the edges they went out
    /// through.
    throws: VecDeque<(Edge, Throw)>,
}

impl World {
    /// Creates a world the size of `bounds`, with a body for each of `frames`, and gravity pulling straight down.
    ///
    /// # Panics
    ///
    /// If `bounds` or a frame has a size that isn't finite and positive, a frame's origin isn't finite, or its
    /// corner radius is negative or isn't finite. The Swift side checks views before they get here, so this is a
    /// bug, not an input to recover from.
    pub fn new(width: f32, height: f32, frames: &[Rect]) -> Self {
        assert!(
            is_positive(width) && is_positive(height),
            "bounds must be finite and positive"
        );
        let mut physics = PhysicsWorld::new();
        physics.gravity = Vector::Y * GRAVITY;
        physics.integration_parameters.dt = STEP;
        let [width, height] = [width, height].map(|points| points / POINTS_PER_METRE);
        let (walls, edge_walls) = add_walls(&mut physics, width, height);
        let mut world = Self {
            physics,
            walls,
            edge_walls,
            width,
            height,
            bodies: Vec::with_capacity(frames.len()),
            unsimulated: 0.0,
            gravity: Vector::Y,
            gravity_scale: 1.0,
            jolt: Vector::ZERO,
            pull: Vector::Y,
            bounciness: DEFAULT_BOUNCINESS,
            time_scale: 1.0,
            grab: None,
            sling: None,
            black_hole: None,
            velocities: Vec::with_capacity(frames.len()),
            impact: 0.0,
            impact_index: 0,
            openings: [None; 4],
            throws: VecDeque::new(),
        };
        world.add(frames);
        world
    }

    /// Adds a body for each of `frames`, falling from where it is.
    ///
    /// # Panics
    ///
    /// As [`World::new`] does, for a frame without a size, a place or a corner radius.
    pub fn add(&mut self, frames: &[Rect]) {
        // The spins carry on from the views already here, so a view added next to one doesn't spin like it.
        let spins = spins().skip(self.bodies.len());
        for (frame, spin) in frames.iter().zip(spins) {
            let body = add_body(&mut self.physics, frame, spin, self.bounciness);
            self.bodies.push(body);
        }
    }

    /// Points gravity in `direction`, in units of full gravity on the screen's axes, so `(0, 1)` is straight
    /// down. A change smaller than the sensor's jitter changes nothing.
    pub fn set_gravity(&mut self, direction: Vector) {
        assert!(direction.is_finite(), "gravity must be finite");
        self.gravity = direction;
        self.apply_pull();
    }

    /// Sets how strongly gravity pulls, as a share of its usual strength: 0 lets views float.
    ///
    /// # Panics
    ///
    /// If `scale` is negative or isn't finite.
    pub fn set_gravity_scale(&mut self, scale: f32) {
        assert!(
            scale.is_finite() && scale >= 0.0,
            "gravity's scale must be finite and not negative"
        );
        self.gravity_scale = scale;
        self.apply_pull();
    }

    /// Sets the pull of the phone's own motion, in units of full gravity on the screen's axes. Moving the phone one
    /// way throws the views the other, so the caller passes the phone's acceleration turned around.
    pub fn set_jolt(&mut self, jolt: Vector) {
        assert!(jolt.is_finite(), "a jolt must be finite");
        let strength = jolt.length();
        self.jolt = Vector::ZERO;
        // Only what's past the tremor counts, so a jolt grows smoothly from nothing.
        if strength > TREMOR {
            self.jolt = jolt * ((strength - TREMOR) / strength);
        }
        self.apply_pull();
    }

    /// Sets the share of its speed a view keeps when it bounces, from 0 to 1, for the views here and those added
    /// later.
    ///
    /// # Panics
    ///
    /// If `bounciness` isn't between 0 and 1.
    pub fn set_bounciness(&mut self, bounciness: f32) {
        assert!((0.0..=1.0).contains(&bounciness), "bounciness goes from 0 to 1");
        self.bounciness = bounciness;
        for body in &self.bodies {
            self.physics.colliders[body.collider].set_restitution(bounciness);
        }
    }

    /// Sets how fast time passes in the world, as a share of real time: 0.25 plays the fall at a quarter of its
    /// speed, and 1 in real time, where every world starts.
    ///
    /// # Panics
    ///
    /// If `scale` isn't more than 0 and at most 1.
    pub fn set_time_scale(&mut self, scale: f32) {
        assert!(scale > 0.0 && scale <= 1.0, "time's scale goes from just above 0 to 1");
        self.time_scale = scale;
    }

    /// Holds the view at `index` by the point `finger`, in points, and pulls it along as the finger moves. A view
    /// held elsewhere is let go first. A view thrown to the other phone can't be held, even while part of it is still
    /// on this screen.
    ///
    /// # Panics
    ///
    /// If there's no view at `index`, or `finger` isn't finite.
    pub fn grab(&mut self, index: usize, finger: Vector) {
        assert!(finger.is_finite(), "a finger must be somewhere");
        self.release();
        if self.bodies[index].presence != Presence::Here {
            return;
        }
        let handle = self.bodies[index].handle;
        // Pulling back the view in the sling stretches the band, so the pin holding it lets go.
        if let Some(sling) = &mut self.sling
            && sling.body == handle
            && let Some(pin) = sling.pin.take()
        {
            self.physics.remove_impulse_joint(pin);
        }
        let finger = finger / POINTS_PER_METRE;
        let body = &mut self.physics.bodies[handle];
        let anchor = body.position().inverse_transform_point(finger);
        body.set_angular_damping(GRAB_ANGULAR_DAMPING);
        body.wake_up(true);
        self.grab = Some(Grab {
            body: handle,
            anchor,
            finger,
        });
    }

    /// Moves the finger holding a view to `finger`, in points. Without a view held, it does nothing.
    pub fn drag(&mut self, finger: Vector) {
        assert!(finger.is_finite(), "a finger must be somewhere");
        if let Some(grab) = &mut self.grab {
            grab.finger = finger / POINTS_PER_METRE;
        }
    }

    /// Lets go of the view held, which keeps the speed it had: a quick drag throws it. The view in the sling is thrown
    /// by the sling instead.
    pub fn release(&mut self) {
        let Some(grab) = self.grab.take() else {
            return;
        };
        self.physics.bodies[grab.body].set_angular_damping(0.0);
        self.shoot(grab.body);
    }

    /// Pushes every view away from `point`, in points: those near it fast, and those [`BLAST_RADIUS`] away half as
    /// fast.
    pub fn blast(&mut self, point: Vector) {
        assert!(point.is_finite(), "a blast must be somewhere");
        let centre = point / POINTS_PER_METRE;
        for body in self.bodies.iter().filter(|body| body.presence == Presence::Here) {
            let body = &mut self.physics.bodies[body.handle];
            let away = body.center_of_mass() - centre;
            // A view right on the blast has no way away from it, so it goes up.
            let direction = away.try_normalize().unwrap_or(-Vector::Y);
            let speed = BLAST_SPEED / (1.0 + (away.length() / BLAST_RADIUS).powi(2));
            let impulse = direction * speed * body.mass();
            body.apply_impulse(impulse, true);
        }
    }

    /// Throws every view up into the air, each at its own speed and a little to one side, so they fly apart and
    /// tumble into each other on the way down. Like the spins, the speeds follow from the order of the views, so a
    /// toss plays out the same every time.
    pub fn toss(&mut self) {
        for (body, phase) in self.bodies.iter().zip(phases()) {
            if body.presence != Presence::Here {
                continue;
            }
            let body = &mut self.physics.bodies[body.handle];
            let up = TOSS_SPEED * (0.5 + 0.5 * phase);
            // Doubling the phase gives a second spread that doesn't follow the first, so a fast view isn't always
            // thrown the same way.
            let sideways = TOSS_SIDEWAYS * ((phase * 2.0).fract() * 2.0 - 1.0);
            let impulse = Vector::new(sideways, -up) * body.mass();
            body.apply_impulse(impulse, true);
        }
    }

    /// Puts a black hole at `point`, in points, or moves it there: every view is pulled towards it, swirling
    /// clockwise, and gathers around it until [`World::stop_attracting`].
    pub fn attract(&mut self, point: Vector) {
        assert!(point.is_finite(), "a black hole must be somewhere");
        self.black_hole = Some(point / POINTS_PER_METRE);
    }

    /// Takes the black hole away, and the views fall again. Without one, it does nothing.
    pub fn stop_attracting(&mut self) {
        self.black_hole = None;
    }

    /// Pins the view at `index` where `point`, in points, is now, as a screw through it there would: the view swings
    /// round the pin and hangs from it, until [`World::unpin`]. The point is usually on the view, but needn't be. A
    /// view pinned already gets another pin, and pinned at two points, it holds still.
    ///
    /// # Panics
    ///
    /// If there's no view at `index`, or `point` isn't finite.
    pub fn pin(&mut self, index: usize, point: Vector) {
        assert!(point.is_finite(), "a pin must be somewhere");
        let point = point / POINTS_PER_METRE;
        let handle = self.bodies[index].handle;
        let anchor = self.physics.bodies[handle].position().inverse_transform_point(point);
        self.physics
            .insert_impulse_joint(self.walls, handle, hinge(point, anchor));
    }

    /// Joins the views at `first` and `second` where `point`, in points, is now, like a hinge: each swings round it
    /// with the other, as links of a chain do, until [`World::unpin`] on either. The two no longer collide, so the
    /// point can be where they overlap, and joined at two points, they hold together as one.
    ///
    /// # Panics
    ///
    /// If there's no view at either index, they're the same view, or `point` isn't finite.
    pub fn join(&mut self, first: usize, second: usize, point: Vector) {
        assert!(point.is_finite(), "a joint must be somewhere");
        assert_ne!(first, second, "a view can't be joined to itself");
        let point = point / POINTS_PER_METRE;
        let [first, second] = [first, second].map(|index| self.bodies[index].handle);
        let [first_anchor, second_anchor] =
            [first, second].map(|handle| self.physics.bodies[handle].position().inverse_transform_point(point));
        let joint = hinge(first_anchor, second_anchor).contacts_enabled(false);
        self.physics.insert_impulse_joint(first, second, joint);
    }

    /// Takes every pin out of the view at `index`, and every joint between it and another view, so it falls free. A
    /// view without either stays as it is.
    ///
    /// # Panics
    ///
    /// If there's no view at `index`.
    pub fn unpin(&mut self, index: usize) {
        let handle = self.bodies[index].handle;
        let joints: Vec<_> = self
            .physics
            .impulse_joints_with(handle)
            .map(|(_, _, joint, _)| joint)
            .collect();
        for joint in joints {
            self.physics.remove_impulse_joint(joint);
        }
        // The pin holding the view in the sling is gone with the rest.
        if self.sling.as_ref().is_some_and(|sling| sling.body == handle) {
            self.sling = None;
        }
    }

    /// Sets how heavy the view at `index` is for its size, as a share of the usual, where every view starts: at 10 it
    /// shoves the others aside, and at 0.1 anything knocks it away. It changes what a view does to the others and they
    /// to it, but not how fast it falls.
    ///
    /// # Panics
    ///
    /// If there's no view at `index`, or `density` isn't finite and more than 0.
    pub fn set_density(&mut self, index: usize, density: f32) {
        assert!(is_positive(density), "a density must be finite and more than 0");
        self.physics.colliders[self.bodies[index].collider].set_density(density);
    }

    /// Stops every view where it is, without speed or spin, so a stack laid out to stand, like a tower of blocks,
    /// stands until something knocks it. Views start a fall with a little spin each, which would topple it.
    pub fn steady(&mut self) {
        for body in self.bodies.iter().filter(|body| body.presence == Presence::Here) {
            let body = &mut self.physics.bodies[body.handle];
            body.set_linvel(Vector::ZERO, false);
            body.set_angvel(0.0, false);
        }
    }

    /// Puts the view at `index` in the sling where it is now: it stays there, held by its centre, until a finger pulls
    /// it back and lets go, and then it flies off the other way, faster the further it was pulled. There's one sling,
    /// so a view in it already falls out.
    ///
    /// # Panics
    ///
    /// If there's no view at `index`.
    pub fn sling(&mut self, index: usize) {
        if let Some(Sling { pin: Some(pin), .. }) = self.sling.take() {
            self.physics.remove_impulse_joint(pin);
        }
        let handle = self.bodies[index].handle;
        let rest = self.physics.bodies[handle].translation();
        let pin = self
            .physics
            .insert_impulse_joint(self.walls, handle, hinge(rest, Vector::ZERO));
        self.sling = Some(Sling {
            body: handle,
            rest,
            pin: Some(pin),
        });
    }

    /// Whether a view is in the sling, waiting to be thrown.
    #[must_use]
    pub fn is_sling_loaded(&self) -> bool {
        self.sling.is_some()
    }

    /// Opens the wall along `edge` onto another phone's screen, which starts `gap` centimetres beyond it, on this
    /// screen of `points_per_centimetre`. A view whose centre then goes out through the edge, moving out, is thrown:
    /// it leaves a [`Throw`] for [`World::take_throw`], flies straight on until it's off the screen, and waits beyond
    /// it, out of the world, until [`World::catch`] brings it back. A view whose centre is off the screen when an edge
    /// opens waits the same way, so one phone can start with the views the others throw it. Each edge can open once.
    ///
    /// # Panics
    ///
    /// If `edge` is open already, `points_per_centimetre` isn't finite and more than 0, or `gap` is negative or isn't
    /// finite.
    pub fn open_edge(&mut self, edge: Edge, points_per_centimetre: f32, gap: f32) {
        assert!(self.openings[edge.index()].is_none(), "an edge opens once");
        assert!(is_positive(points_per_centimetre), "a centimetre must be some points");
        assert!(gap.is_finite() && gap >= 0.0, "screens can't overlap");
        self.physics.remove_collider(self.edge_walls.along(edge));
        let [width, height] = [self.width, self.height];
        let origin = match edge {
            Edge::Left => Vector::new(0.0, height),
            Edge::Right => Vector::new(width, height),
            Edge::Top => Vector::new(width / 2.0, 0.0),
            Edge::Bottom => Vector::new(width / 2.0, height),
        };
        self.openings[edge.index()] = Some(Opening {
            edge,
            origin,
            points_per_centimetre,
            gap,
        });
        for body in &mut self.bodies {
            let rigid_body = &mut self.physics.bodies[body.handle];
            let centre = rigid_body.translation();
            let is_on_screen = (0.0..=width).contains(&centre.x) && (0.0..=height).contains(&centre.y);
            if body.presence == Presence::Here && !is_on_screen {
                rigid_body.set_enabled(false);
                body.presence = Presence::Away;
            }
        }
    }

    /// Takes the oldest throw the caller hasn't taken yet, with the edge it went out through, for the caller to send to
    /// the phone beyond that edge.
    pub fn take_throw(&mut self) -> Option<(Edge, Throw)> {
        self.throws.pop_front()
    }

    /// Catches a view another phone threw, through `edge`, the edge facing that phone: it comes in where its centre
    /// left the other screen, at the same place along the edge and as fast, in centimetres, as it went. It comes in at
    /// least at [`MIN_THROW_SPEED`], and never inside the walls along the edge. Returns whether it was caught: a throw
    /// is left alone if `edge` isn't open, or it's from a fall of a different number of views.
    pub fn catch(&mut self, edge: Edge, throw: &Throw) -> bool {
        let Some(opening) = self.openings[edge.index()] else {
            return false;
        };
        if usize::try_from(throw.count) != Ok(self.bodies.len()) {
            return false;
        }
        let Some(body) = usize::try_from(throw.index)
            .ok()
            .and_then(|index| self.bodies.get_mut(index))
        else {
            return false;
        };
        let extent = self.physics.colliders[body.collider]
            .shape()
            .compute_local_aabb()
            .half_extents();
        let (sine, cosine) = throw.angle.sin_cos();
        let half_width = extent.x * cosine.abs() + extent.y * sine.abs();
        let half_height = extent.x * sine.abs() + extent.y * cosine.abs();
        // The other screen's edge, which its centre was on, is the gap beyond this one's.
        let crossing = opening.origin
            + edge.outward() * opening.to_metres(opening.gap)
            + edge.along() * opening.to_metres(throw.along);
        let centre = match edge {
            Edge::Left | Edge::Right => Vector::new(crossing.x, between(crossing.y, half_height, self.height)),
            Edge::Top | Edge::Bottom => Vector::new(between(crossing.x, half_width, self.width), crossing.y),
        };
        let inward = opening.to_metres(throw.outward).max(MIN_THROW_SPEED);
        let rigid_body = &mut self.physics.bodies[body.handle];
        rigid_body.set_enabled(true);
        rigid_body.set_body_type(RigidBodyType::Dynamic, true);
        rigid_body.set_translation(centre, true);
        rigid_body.set_rotation(Rotation::from_angle(throw.angle), true);
        rigid_body.set_linvel(
            -edge.outward() * inward + edge.along() * opening.to_metres(throw.sideways),
            true,
        );
        rigid_body.set_angvel(throw.spin, true);
        limit_speed(rigid_body);
        body.presence = Presence::Here;
        true
    }

    /// Simulates `seconds` more, in fixed steps, carrying any remainder over to the next advance.
    ///
    /// # Panics
    ///
    /// If `seconds` is negative or isn't finite.
    pub fn advance(&mut self, seconds: f32) -> Motion {
        assert!(seconds.is_finite() && seconds >= 0.0, "time must move forward");
        self.unsimulated = (self.unsimulated + seconds * self.time_scale).min(MAX_ADVANCE);
        self.impact = 0.0;
        while self.unsimulated >= STEP {
            self.step();
            self.unsimulated -= STEP;
        }
        self.motion()
    }

    /// The hardest impact in the last advance: the change of speed it caused, in points per second, and the view it
    /// hit. Its speed is 0 when nothing hit anything hard enough to feel.
    #[must_use]
    pub fn impact(&self) -> Impact {
        if self.impact < IMPACT_THRESHOLD {
            return Impact::default();
        }
        Impact {
            speed: self.impact * POINTS_PER_METRE,
            index: self.impact_index,
        }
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

    fn step(&mut self) {
        self.pull_held_view();
        self.pull_into_black_hole();
        let bodies = &self.physics.bodies;
        self.velocities.clear();
        self.velocities
            .extend(self.bodies.iter().map(|body| bodies[body.handle].linvel()));
        self.physics.step();
        // Gravity changes the speed of every view in the air by this much a step, so only the rest is an impact.
        let pulled = self.physics.gravity * STEP;
        for (index, (body, before)) in self.bodies.iter().zip(&self.velocities).enumerate() {
            if body.presence != Presence::Here {
                continue;
            }
            let body = &mut self.physics.bodies[body.handle];
            if body.is_sleeping() {
                continue;
            }
            let impact = (body.linvel() - *before - pulled).length();
            if impact > self.impact {
                self.impact = impact;
                self.impact_index = index;
            }
            limit_speed(body);
        }
        self.hand_over();
    }

    /// Throws each view whose centre has gone out through an open edge, moving out, to the phone beyond it, and takes
    /// each thrown view that's off the screen out of the world.
    fn hand_over(&mut self) {
        let openings = self.openings;
        if openings.iter().all(Option::is_none) {
            return;
        }
        for index in 0..self.bodies.len() {
            match self.bodies[index].presence {
                Presence::Here => {
                    for opening in openings.into_iter().flatten() {
                        if self.throw_if_out(index, opening) {
                            break;
                        }
                    }
                }
                Presence::Leaving(edge) => {
                    if let Some(opening) = openings[edge.index()] {
                        self.put_away_if_gone(index, opening);
                    }
                }
                Presence::Away => {}
            }
        }
    }

    /// Throws the view at `index` through `opening` if its centre is out beyond the edge and moving out: lets go of
    /// it, keeps it flying straight on through everything, and leaves a throw for the caller to send. Returns whether
    /// it was thrown.
    fn throw_if_out(&mut self, index: usize, opening: Opening) -> bool {
        let edge = opening.edge;
        let handle = self.bodies[index].handle;
        let body = &self.physics.bodies[handle];
        let velocity = body.linvel();
        let outward = velocity.dot(edge.outward());
        if opening.beyond(body.translation()) <= 0.0 || outward <= 0.0 {
            return false;
        }
        self.unpin(index);
        if self.grab.as_ref().is_some_and(|grab| grab.body == handle) {
            self.release();
        }
        let outward = outward.max(MIN_THROW_SPEED);
        let sideways = velocity.dot(edge.along());
        let body = &mut self.physics.bodies[handle];
        let throw = Throw {
            index: u32::try_from(index).expect("fewer views than u32 counts"),
            count: u32::try_from(self.bodies.len()).expect("fewer views than u32 counts"),
            along: opening.to_centimetres(opening.along(body.translation())),
            outward: opening.to_centimetres(outward),
            sideways: opening.to_centimetres(sideways),
            angle: body.rotation().angle(),
            spin: body.angvel(),
        };
        // A body moved by its velocity alone feels no gravity and hits nothing, so it can't turn back onto this screen
        // once the other phone has it. It still shoves views in its way, as the real thing would.
        body.set_body_type(RigidBodyType::KinematicVelocityBased, true);
        body.set_linvel(edge.outward() * outward + edge.along() * sideways, true);
        self.bodies[index].presence = Presence::Leaving(edge);
        self.throws.push_back((edge, throw));
        true
    }

    /// Takes the view at `index`, thrown through `opening`, out of the world once all of it is beyond the edge.
    fn put_away_if_gone(&mut self, index: usize, opening: Opening) {
        let body = &self.bodies[index];
        let bounds = self.physics.colliders[body.collider].compute_aabb();
        let corners = [
            bounds.mins,
            bounds.maxs,
            Vector::new(bounds.mins.x, bounds.maxs.y),
            Vector::new(bounds.maxs.x, bounds.mins.y),
        ];
        let nearest = corners
            .into_iter()
            .map(|corner| opening.beyond(corner))
            .fold(f32::INFINITY, f32::min);
        if nearest <= 0.0 {
            return;
        }
        self.physics.bodies[body.handle].set_enabled(false);
        self.bodies[index].presence = Presence::Away;
    }

    /// Throws `released`, if it's the view in the sling, the other way from where it was pulled, and empties the sling.
    /// Pulled back less than [`SLING_SLACK`], it goes back into the sling instead.
    fn shoot(&mut self, released: RigidBodyHandle) {
        let Some(sling) = &mut self.sling else {
            return;
        };
        if sling.body != released {
            return;
        }
        let pull = sling.rest - self.physics.bodies[released].translation();
        if pull.length() < SLING_SLACK {
            let pin = self
                .physics
                .insert_impulse_joint(self.walls, released, hinge(sling.rest, Vector::ZERO));
            sling.pin = Some(pin);
            return;
        }
        self.sling = None;
        let body = &mut self.physics.bodies[released];
        body.set_linvel(pull * SLING_STRENGTH, true);
        body.set_angvel(0.0, true);
        limit_speed(body);
    }

    /// Pulls the view held towards the finger, by a critically damped spring between the finger and the point it
    /// holds: it closes the gap as fast as it can without overshooting.
    fn pull_held_view(&mut self) {
        let Some(grab) = &self.grab else {
            return;
        };
        let body = &mut self.physics.bodies[grab.body];
        let anchor = body.position().transform_point(grab.anchor);
        let velocity = body.velocity_at_point(anchor);
        let acceleration = (grab.finger - anchor) * GRAB_STIFFNESS.powi(2) - velocity * (2.0 * GRAB_STIFFNESS);
        body.apply_impulse_at_point(acceleration * body.mass() * STEP, anchor, true);
        // A finger far away asks for any speed at all, and the step that follows would move the view by it.
        limit_speed(body);
    }

    /// Pulls every view towards the black hole, if there is one: at full strength from anywhere outside its core,
    /// partly sideways so they swirl, and against their speed so they settle around it.
    fn pull_into_black_hole(&mut self) {
        let Some(centre) = self.black_hole else {
            return;
        };
        for body in self.bodies.iter().filter(|body| body.presence == Presence::Here) {
            let body = &mut self.physics.bodies[body.handle];
            let towards = centre - body.center_of_mass();
            let distance = towards.length();
            let Some(inwards) = towards.try_normalize() else {
                continue;
            };
            // Clockwise on the screen, whose y axis points down.
            let sideways = Vector::new(inwards.y, -inwards.x);
            let strength = BLACK_HOLE_PULL * (distance / BLACK_HOLE_CORE).min(1.0);
            let acceleration = (inwards + sideways * BLACK_HOLE_SWIRL) * strength - body.linvel() * BLACK_HOLE_DRAG;
            body.apply_impulse(acceleration * body.mass() * STEP, true);
            limit_speed(body);
        }
    }

    /// Applies gravity, scaled, plus the phone's own motion, unless that changes the pull by less than the sensor's
    /// jitter.
    fn apply_pull(&mut self) {
        let pull = (self.gravity * self.gravity_scale + self.jolt).clamp_length_max(MAX_PULL);
        if pull.distance(self.pull) < WAKE_THRESHOLD {
            return;
        }
        self.pull = pull;
        self.physics.gravity = pull * GRAVITY;
        self.physics.wake_up_all(true);
    }

    fn motion(&self) -> Motion {
        let is_moving = self.bodies.iter().any(|body| match body.presence {
            Presence::Here => !self.physics.bodies[body.handle].is_sleeping(),
            Presence::Leaving(_) => true,
            Presence::Away => false,
        });
        if is_moving {
            return Motion::Moving;
        }
        Motion::Resting
    }
}

fn is_positive(value: f32) -> bool {
    value.is_finite() && value > 0.0
}

/// `centre`, moved if it must be so a body `half` its size across stays between 0 and `size`, or in the middle of a
/// space too small for it.
fn between(centre: f32, half: f32, size: f32) -> f32 {
    centre.clamp(half.min(size / 2.0), (size - half).max(size / 2.0))
}

/// Adds the four walls, just outside the area from `(0, 0)` to `(width, height)` in metres, as one fixed body, and
/// returns that body and the walls' colliders. Each wall reaches far past the ones across its ends, so a view thrown in
/// through an open edge meets the walls along it even before it's on the screen: one coming in through a side lands on
/// the floor.
fn add_walls(physics: &mut PhysicsWorld, width: f32, height: f32) -> (RigidBodyHandle, Walls) {
    let walls = physics.insert_body(RigidBodyBuilder::fixed());
    let half = WALL_THICKNESS / 2.0;
    let across = ColliderBuilder::cuboid(width / 2.0 + WALL_THICKNESS, half);
    let along = ColliderBuilder::cuboid(half, height / 2.0 + WALL_THICKNESS);
    let mut add = |side: ColliderBuilder| physics.insert_collider(side.friction(FRICTION), Some(walls));
    let bottom = add(across.clone().translation(Vector::new(width / 2.0, height + half)));
    let top = add(across.translation(Vector::new(width / 2.0, -half)));
    let left = add(along.clone().translation(Vector::new(-half, height / 2.0)));
    let right = add(along.translation(Vector::new(width + half, height / 2.0)));
    (
        walls,
        Walls {
            left,
            right,
            top,
            bottom,
        },
    )
}

/// Adds a body the shape of `frame`, at its place, starting to spin at `spin` radians per second.
fn add_body(physics: &mut PhysicsWorld, frame: &Rect, spin: f32, bounciness: f32) -> Body {
    assert!(
        is_positive(frame.width) && is_positive(frame.height),
        "a view must have a size"
    );
    assert!(frame.x.is_finite() && frame.y.is_finite(), "a view must have a place");
    assert!(
        frame.corner_radius.is_finite() && frame.corner_radius >= 0.0,
        "a view's corners must be rounded by a finite radius, 0 or more"
    );
    let start = Vector::new(frame.x + frame.width / 2.0, frame.y + frame.height / 2.0) / POINTS_PER_METRE;
    // Continuous collision detection stops a view flung hard from passing through another between two steps.
    let body = RigidBodyBuilder::dynamic()
        .translation(start)
        .angvel(spin)
        .ccd_enabled(true);
    // The walls don't bounce, so a view's own bounciness decides, and not the average of the two.
    let collider = ColliderBuilder::new(shape_of(frame))
        .restitution(bounciness)
        .restitution_combine_rule(CoefficientCombineRule::Max)
        .friction(FRICTION);
    let (handle, collider) = physics.insert(body, collider);
    Body {
        handle,
        collider,
        start,
        presence: Presence::Here,
    }
}

/// A hinge between two bodies at `first_anchor` on the first and `second_anchor` on the second, in each one's own
/// metres, with a motor that holds their turn at nothing, but not hard, as its friction.
fn hinge(first_anchor: Vector, second_anchor: Vector) -> RevoluteJointBuilder {
    RevoluteJointBuilder::new()
        .local_anchor1(first_anchor)
        .local_anchor2(second_anchor)
        .motor_velocity(0.0, HINGE_FRICTION)
}

/// The shape of `frame` in metres, centred on its centre: a rectangle with its corners rounded, a capsule if it's
/// round from end to end along one side, and a ball if it's round all over. Rounded rectangles get as thin as
/// capsules and balls, but they work harder in every step, and a flat side that's no length at all can make
/// contacts flicker.
fn shape_of(frame: &Rect) -> SharedShape {
    let half_width = frame.width / 2.0;
    let half_height = frame.height / 2.0;
    let radius = frame.corner_radius.min(half_width).min(half_height);
    let is_round_across = radius > half_height - ROUND_TOLERANCE;
    let is_round_down = radius > half_width - ROUND_TOLERANCE;
    let [half_width, half_height, radius] = [half_width, half_height, radius].map(|points| points / POINTS_PER_METRE);
    if is_round_across && is_round_down {
        return SharedShape::ball(radius);
    }
    if is_round_across {
        return SharedShape::capsule_x(half_width - radius, radius);
    }
    if is_round_down {
        return SharedShape::capsule_y(half_height - radius, radius);
    }
    if radius > 0.0 {
        return SharedShape::round_cuboid(half_width - radius, half_height - radius, radius);
    }
    SharedShape::cuboid(half_width, half_height)
}

/// Slows `body` to [`MAX_SPEED`] if it's going faster.
fn limit_speed(body: &mut RigidBody) {
    let velocity = body.linvel();
    let speed = velocity.length();
    if speed > MAX_SPEED {
        body.set_linvel(velocity * (MAX_SPEED / speed), false);
    }
}

/// An endless run of numbers in `0..1`, each far from the last, spread evenly by the golden ratio: one for each
/// view, so neighbours behave differently without randomness.
fn phases() -> impl Iterator<Item = f32> {
    std::iter::successors(Some(GOLDEN_RATIO_FRACTION), |phase| {
        Some((phase + GOLDEN_RATIO_FRACTION).fract())
    })
}

/// An endless run of spins, spread evenly across [`SPIN_RANGE`] around zero.
fn spins() -> impl Iterator<Item = f32> {
    phases().map(|phase| (phase - 0.5) * SPIN_RANGE)
}
