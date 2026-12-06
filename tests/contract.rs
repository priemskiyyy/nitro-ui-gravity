//! The C ABI's contract, tested only through the functions Swift calls.

use std::ptr;

use gravity_core::{
    GRAVITY_EDGE_BOTTOM, GRAVITY_EDGE_LEFT, GRAVITY_EDGE_RIGHT, GRAVITY_EDGE_TOP, GRAVITY_THROW_SIZE, GravityFrame,
    GravityImpact, GravityPose, GravityWorld, gravity_world_add, gravity_world_advance, gravity_world_attract,
    gravity_world_blast, gravity_world_catch, gravity_world_create, gravity_world_destroy, gravity_world_drag,
    gravity_world_grab, gravity_world_impact, gravity_world_is_sling_loaded, gravity_world_join,
    gravity_world_open_edge, gravity_world_pin, gravity_world_release, gravity_world_set_bounciness,
    gravity_world_set_density, gravity_world_set_gravity, gravity_world_set_gravity_scale, gravity_world_set_jolt,
    gravity_world_set_time_scale, gravity_world_sling, gravity_world_steady, gravity_world_stop_attracting,
    gravity_world_take_throw, gravity_world_toss, gravity_world_unpin, gravity_world_write_poses,
};

const WIDTH: f32 = 400.0;
const HEIGHT: f32 = 800.0;
const FRAME: f32 = 1.0 / 120.0;

/// A world that destroys itself, so a failing assertion doesn't leak it.
struct World {
    pointer: *mut GravityWorld,
    count: usize,
}

impl World {
    fn new(frames: &[GravityFrame]) -> Self {
        // SAFETY: the pointer and count describe `frames`.
        let pointer = unsafe { gravity_world_create(WIDTH, HEIGHT, frames.as_ptr(), frames.len()) };
        Self {
            pointer,
            count: frames.len(),
        }
    }

    fn set_gravity(&mut self, x: f32, y: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_set_gravity(self.pointer, x, y) };
    }

    fn set_gravity_scale(&mut self, scale: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_set_gravity_scale(self.pointer, scale) };
    }

    fn set_jolt(&mut self, x: f32, y: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_set_jolt(self.pointer, x, y) };
    }

    fn set_bounciness(&mut self, bounciness: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_set_bounciness(self.pointer, bounciness) };
    }

    fn add(&mut self, frames: &[GravityFrame]) {
        // SAFETY: the world is live and only this call uses it, and the pointer and count describe `frames`.
        unsafe { gravity_world_add(self.pointer, frames.as_ptr(), frames.len()) };
        self.count += frames.len();
    }

    fn grab(&mut self, index: usize, x: f32, y: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_grab(self.pointer, index, x, y) };
    }

    fn drag(&mut self, x: f32, y: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_drag(self.pointer, x, y) };
    }

    fn release(&mut self) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_release(self.pointer) };
    }

    fn blast(&mut self, x: f32, y: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_blast(self.pointer, x, y) };
    }

    fn toss(&mut self) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_toss(self.pointer) };
    }

    fn attract(&mut self, x: f32, y: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_attract(self.pointer, x, y) };
    }

    fn stop_attracting(&mut self) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_stop_attracting(self.pointer) };
    }

    fn pin(&mut self, index: usize, x: f32, y: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_pin(self.pointer, index, x, y) };
    }

    fn unpin(&mut self, index: usize) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_unpin(self.pointer, index) };
    }

    fn join(&mut self, first: usize, second: usize, x: f32, y: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_join(self.pointer, first, second, x, y) };
    }

    fn set_density(&mut self, index: usize, density: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_set_density(self.pointer, index, density) };
    }

    fn steady(&mut self) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_steady(self.pointer) };
    }

    fn sling(&mut self, index: usize) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_sling(self.pointer, index) };
    }

    fn is_sling_loaded(&self) -> bool {
        // SAFETY: the world is live and nothing changes it during the call.
        unsafe { gravity_world_is_sling_loaded(self.pointer) }
    }

    fn set_time_scale(&mut self, scale: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_set_time_scale(self.pointer, scale) };
    }

    fn open_edge(&mut self, edge: u32, points_per_centimetre: f32, gap: f32) {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_open_edge(self.pointer, edge, points_per_centimetre, gap) };
    }

    /// The oldest throw not taken yet, if any: the edge it went out through, and its bytes.
    fn take_throw(&mut self) -> Option<(u32, [u8; GRAVITY_THROW_SIZE])> {
        let mut edge = u32::MAX;
        let mut bytes = [0; GRAVITY_THROW_SIZE];
        // SAFETY: the world is live and only this call uses it, `edge` has room for an edge, and `bytes` for a throw.
        let was_taken = unsafe { gravity_world_take_throw(self.pointer, &raw mut edge, bytes.as_mut_ptr()) };
        was_taken.then_some((edge, bytes))
    }

    fn catch(&mut self, edge: u32, throw: &[u8; GRAVITY_THROW_SIZE]) -> bool {
        // SAFETY: the world is live and only this call uses it, and `throw` holds a throw's bytes.
        unsafe { gravity_world_catch(self.pointer, edge, throw.as_ptr()) }
    }

    fn impact(&self) -> GravityImpact {
        // SAFETY: the world is live and nothing changes it during the call.
        unsafe { gravity_world_impact(self.pointer) }
    }

    /// Advances `seconds`, a frame at a time.
    fn run(&mut self, seconds: f32) {
        // Truncating is fine: a part of a frame is too short to matter here.
        #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
        let frames = (seconds / FRAME) as usize;
        for _ in 0..frames {
            self.advance(FRAME);
        }
    }

    fn advance(&mut self, seconds: f32) -> bool {
        // SAFETY: the world is live and only this call uses it.
        unsafe { gravity_world_advance(self.pointer, seconds) }
    }

    /// Advances a frame at a time until every view rests, for at most a minute of simulated time.
    fn settle(&mut self) {
        let frames = (0..60 * 120).take_while(|_| self.advance(FRAME)).count();
        assert!(frames < 60 * 120, "the views never came to rest");
    }

    fn poses(&self) -> Vec<GravityPose> {
        let mut poses = vec![GravityPose::default(); self.count];
        // SAFETY: the world is live, and `poses` has room for one pose per view.
        unsafe { gravity_world_write_poses(self.pointer, poses.as_mut_ptr(), poses.len()) };
        poses
    }
}

impl Drop for World {
    fn drop(&mut self) {
        // SAFETY: the pointer came from `gravity_world_create` and isn't used after this.
        unsafe { gravity_world_destroy(self.pointer) };
    }
}

fn frame(x: f32, y: f32, width: f32, height: f32) -> GravityFrame {
    rounded(x, y, width, height, 0.0)
}

fn rounded(x: f32, y: f32, width: f32, height: f32, corner_radius: f32) -> GravityFrame {
    GravityFrame {
        x,
        y,
        width,
        height,
        corner_radius,
    }
}

/// A grid of `count` small views across the top half of the screen, like the tiles of a home screen.
fn tiles(count: u8) -> Vec<GravityFrame> {
    (0..count)
        .map(|index| {
            let column = f32::from(index % 5);
            let row = f32::from(index / 5);
            frame(20.0 + column * 75.0, 40.0 + row * 75.0, 60.0, 60.0)
        })
        .collect()
}

fn assert_near(actual: f32, expected: f32, tolerance: f32) {
    assert!(
        (actual - expected).abs() <= tolerance,
        "{actual} isn't within {tolerance} of {expected}"
    );
}

#[test]
fn views_start_where_they_are() {
    let world = World::new(&tiles(10));

    assert!(world.poses().iter().all(|pose| *pose == GravityPose::default()));
}

#[test]
fn a_view_in_mid_air_falls_to_the_floor_and_rests_there() {
    let mut world = World::new(&[frame(170.0, 100.0, 60.0, 60.0)]);

    world.settle();

    // The view's centre started at 130 and ends half its height above the floor at 800, at 770.
    assert_near(world.poses()[0].y, 640.0, 1.0);
}

#[test]
fn gravity_to_the_left_piles_a_view_against_the_left_wall() {
    let mut world = World::new(&[frame(170.0, 370.0, 60.0, 60.0)]);
    world.set_gravity(-1.0, 0.0);

    world.settle();

    // The view's centre started at 200 and ends half its width from the wall at 0, at 30.
    assert_near(world.poses()[0].x, -170.0, 1.0);
}

#[test]
fn views_never_leave_the_screen_whatever_the_gravity() {
    let mut world = World::new(&tiles(20));
    let starts: Vec<(f32, f32)> = tiles(20).iter().map(|tile| (tile.x + 30.0, tile.y + 30.0)).collect();
    // Gravity swings all the way round, a little more each tenth of a second, as when the phone is turned over.
    for turn in 0..200_u8 {
        let angle = f32::from(turn) * 0.4;
        world.set_gravity(angle.sin(), angle.cos());
        for _ in 0..12 {
            world.advance(FRAME);
        }
        for (pose, (x, y)) in world.poses().iter().zip(&starts) {
            let (centre_x, centre_y) = (x + pose.x, y + pose.y);
            assert!((0.0..=WIDTH).contains(&centre_x) && (0.0..=HEIGHT).contains(&centre_y));
        }
    }
}

#[test]
fn a_resting_pile_stays_at_rest_while_the_sensor_jitters() {
    let mut world = World::new(&tiles(10));
    world.settle();
    let rested = world.poses();

    world.set_gravity(0.01, 0.99);
    let is_moving = world.advance(FRAME);

    assert!(!is_moving);
    assert_eq!(world.poses(), rested);
}

#[test]
fn tilting_the_phone_wakes_a_resting_pile() {
    let mut world = World::new(&tiles(10));
    world.settle();

    world.set_gravity(0.5, 0.87);

    assert!(world.advance(FRAME));
}

#[test]
fn a_long_frame_simulates_no_more_than_four_steps() {
    let mut stalled = World::new(&tiles(10));
    let mut steady = World::new(&tiles(10));

    stalled.advance(1.0);
    steady.advance(4.0 * FRAME);

    assert_eq!(stalled.poses(), steady.poses());
}

#[test]
fn the_same_fall_plays_out_the_same_way_twice() {
    let mut first = World::new(&tiles(20));
    let mut second = World::new(&tiles(20));

    for _ in 0..240 {
        first.advance(FRAME);
        second.advance(FRAME);
    }

    assert_eq!(first.poses(), second.poses());
}

#[test]
fn neighbouring_views_start_with_different_spins() {
    let mut world = World::new(&tiles(10));

    world.advance(FRAME);

    // Neighbours' spins differ by at least half a radian a second, so after one frame their angles differ by at least
    // half a radian times the frame's length. The tiles stand apart, so nothing has touched them yet.
    let angles: Vec<f32> = world.poses().iter().map(|pose| pose.angle).collect();
    assert!(angles.windows(2).all(|pair| (pair[0] - pair[1]).abs() > 0.5 * FRAME));
}

#[test]
fn a_world_with_no_views_rests_from_the_start() {
    // SAFETY: a count of 0 needs no frames, so the null pointer is never read.
    let pointer = unsafe { gravity_world_create(WIDTH, HEIGHT, ptr::null(), 0) };
    let mut world = World { pointer, count: 0 };

    assert!(!world.advance(FRAME));
    // SAFETY: the world is live, and a count of 0 needs no room, so the null pointer is never written.
    unsafe { gravity_world_write_poses(world.pointer, ptr::null_mut(), 0) };
}

/// A view resting on the floor, with its centre at (200, 770).
fn view_on_the_floor() -> World {
    let mut world = World::new(&[frame(170.0, 740.0, 60.0, 60.0)]);
    world.settle();
    world
}

#[test]
fn shaking_the_phone_throws_resting_views_about() {
    let mut world = view_on_the_floor();

    // The phone drops fast, so what's in it is thrown up: 1.9 g up, past the tremor and gravity.
    world.set_jolt(0.0, -3.0);
    world.run(0.2);

    assert!(world.poses()[0].y < -40.0, "the view stayed on the floor");
}

#[test]
fn even_a_violent_shake_pulls_no_harder_than_four_times_gravity() {
    let mut world = World::new(&[frame(170.0, 100.0, 60.0, 60.0)]);
    world.set_gravity_scale(0.0);

    world.set_jolt(0.0, 20.0);
    world.run(0.1);

    // Four times gravity moves a view 39 points in a tenth of a second, from rest.
    assert!(world.poses()[0].y < 45.0, "it moved {} points", world.poses()[0].y);
}

#[test]
fn a_hand_trembling_doesnt_wake_a_resting_pile() {
    let mut world = World::new(&tiles(10));
    world.settle();
    let resting = world.poses();

    world.set_jolt(0.06, -0.05);

    assert!(!world.advance(FRAME), "the pile woke up");
    assert_eq!(world.poses(), resting);
}

#[test]
fn without_gravity_views_float_where_they_are() {
    // Far enough apart that they don't touch as they turn.
    let mut world = World::new(&[
        frame(20.0, 300.0, 60.0, 60.0),
        frame(170.0, 300.0, 60.0, 60.0),
        frame(320.0, 300.0, 60.0, 60.0),
    ]);
    world.set_gravity_scale(0.0);

    world.run(1.0);

    assert!(
        world
            .poses()
            .iter()
            .all(|pose| pose.x.abs() < 0.5 && pose.y.abs() < 0.5)
    );
}

#[test]
fn moon_gravity_pulls_a_sixth_as_hard() {
    let mut earth = World::new(&[frame(170.0, 100.0, 60.0, 60.0)]);
    let mut moon = World::new(&[frame(170.0, 100.0, 60.0, 60.0)]);
    moon.set_gravity_scale(0.17);

    earth.run(0.25);
    moon.run(0.25);

    assert_near(moon.poses()[0].y / earth.poses()[0].y, 0.17, 0.01);
}

/// How high a view dropped from near the top bounces after it first reaches the floor, in points.
fn rebound(bounciness: f32) -> f32 {
    let mut world = World::new(&[frame(170.0, 100.0, 60.0, 60.0)]);
    world.set_bounciness(bounciness);
    let floor = 640.0;
    while world.poses()[0].y < floor - 1.0 {
        world.advance(FRAME);
    }
    let mut highest = floor;
    for _ in 0..120 {
        world.advance(FRAME);
        highest = highest.min(world.poses()[0].y);
    }
    floor - highest
}

#[test]
fn a_bouncy_view_bounces_back_most_of_the_way_up() {
    // From 640 points up, a bounce that kept nine tenths of its speed would climb 0.81 of the way back. Rapier's
    // contacts give a little, so it climbs about two thirds.
    assert!(rebound(0.9) > 350.0, "it bounced {} points", rebound(0.9));
    assert!(rebound(0.25) < 60.0, "it bounced {} points", rebound(0.25));
}

#[test]
fn an_added_view_falls_onto_the_views_already_there() {
    let mut world = World::new(&[frame(170.0, 100.0, 60.0, 60.0)]);
    world.settle();

    world.add(&[frame(170.0, 100.0, 60.0, 60.0)]);
    world.settle();

    // The first view's centre rests at 770, so the second's rests 60 above it, at 710, from 130.
    assert_near(world.poses()[1].y, 580.0, 1.0);
}

#[test]
fn a_view_follows_the_finger_holding_it() {
    let mut world = view_on_the_floor();

    world.grab(0, 200.0, 770.0);
    world.drag(260.0, 400.0);
    world.run(1.0);

    // Held by its centre, it hangs from the finger, a few points lower for its weight.
    let pose = world.poses()[0];
    assert_near(pose.x, 60.0, 1.0);
    assert_near(pose.y, -370.0, 8.0);
}

#[test]
fn a_view_held_by_its_end_hangs_turned() {
    let mut world = World::new(&[frame(50.0, 740.0, 300.0, 60.0)]);
    world.settle();

    // Held 10 points from its left end, and lifted clear of the walls, it swings down to hang upright.
    world.grab(0, 60.0, 770.0);
    world.drag(200.0, 250.0);
    world.run(2.0);

    assert!(world.poses()[0].angle.abs() > 1.0, "it hung level");
}

#[test]
fn a_view_let_go_mid_drag_flies_on_past_the_finger() {
    let mut world = view_on_the_floor();
    world.set_gravity_scale(0.0);
    world.grab(0, 200.0, 770.0);
    // Up at 12 metres a second for a third of a second, to 400 points above where it was held.
    for step in 1..=40_u8 {
        world.drag(200.0, 770.0 - 10.0 * f32::from(step));
        world.advance(FRAME);
    }

    world.release();
    world.run(0.25);

    // Still held, it would stop where the finger did, at -400.
    assert!(world.poses()[0].y < -500.0, "it stopped at {}", world.poses()[0].y);
}

#[test]
fn a_thrown_view_never_goes_faster_than_the_speed_limit() {
    let mut world = view_on_the_floor();
    world.set_gravity_scale(0.0);
    world.grab(0, 200.0, 770.0);
    world.drag(200.0, -100_000.0);

    let mut previous = world.poses()[0].y;
    for _ in 0..30 {
        world.advance(FRAME);
        let y = world.poses()[0].y;
        // 30 metres a second is 25 points a frame.
        assert!(previous - y <= 25.1, "it moved {} points in a frame", previous - y);
        previous = y;
    }
}

#[test]
fn a_blast_pushes_views_away_and_nearer_ones_harder() {
    // One view above the blast and one below, each with room to fly before it reaches a wall.
    let mut world = World::new(&[frame(170.0, 300.0, 60.0, 60.0), frame(170.0, 550.0, 60.0, 60.0)]);
    world.set_gravity_scale(0.0);

    // 70 points from the upper view's centre and 180 from the lower one's.
    world.blast(200.0, 400.0);
    world.run(0.05);

    // The near view gets 13 metres a second, and the far one 9.
    let poses = world.poses();
    assert!(poses[0].y < 0.0 && poses[1].y > 0.0, "a view moved towards the blast");
    assert!(-poses[0].y > 1.2 * poses[1].y, "{} against {}", -poses[0].y, poses[1].y);
}

#[test]
fn a_view_landing_is_felt_and_a_resting_one_isnt() {
    let mut world = World::new(&[frame(170.0, 100.0, 60.0, 60.0)]);
    let mut hardest_in_the_air = 0.0_f32;
    while world.poses()[0].y < 600.0 {
        world.advance(FRAME);
        hardest_in_the_air = hardest_in_the_air.max(world.impact().speed);
    }
    let mut hardest_landing = 0.0_f32;
    for _ in 0..30 {
        world.advance(FRAME);
        hardest_landing = hardest_landing.max(world.impact().speed);
    }
    world.settle();
    world.advance(FRAME);

    assert_eq!(hardest_in_the_air, 0.0);
    // It lands at about 16 metres a second, and stops or bounces back.
    assert!(hardest_landing > 1500.0, "the landing felt like {hardest_landing}");
    assert_eq!(world.impact().speed, 0.0);
}

#[test]
fn an_impact_names_the_view_it_hit() {
    // The first and last views rest on the floor from the start, and the middle one falls from high up.
    let mut world = World::new(&[
        frame(20.0, 740.0, 60.0, 60.0),
        frame(170.0, 100.0, 60.0, 60.0),
        frame(320.0, 740.0, 60.0, 60.0),
    ]);

    let impact = (0..240)
        .find_map(|_| {
            world.advance(FRAME);
            let impact = world.impact();
            (impact.speed > 0.0).then_some(impact)
        })
        .expect("nothing landed");

    assert_eq!(impact.index, 1);
}

#[test]
fn slow_motion_plays_a_fall_at_a_quarter_of_its_speed() {
    let frames = [frame(170.0, 100.0, 60.0, 60.0)];
    let mut real_time = World::new(&frames);
    real_time.run(0.2);
    let mut slow_motion = World::new(&frames);
    slow_motion.set_time_scale(0.25);

    slow_motion.run(0.8);

    // About 40 points, give or take a step of the fall.
    assert_near(slow_motion.poses()[0].y, real_time.poses()[0].y, 4.0);
}

#[test]
fn a_toss_throws_resting_views_up_and_they_fall_back() {
    let mut world = view_on_the_floor();
    let resting = world.poses()[0];

    world.toss();
    world.run(0.1);
    let tossed = world.poses()[0];
    world.settle();

    assert!(tossed.y < resting.y - 20.0, "it rose to {}", tossed.y);
    assert_near(world.poses()[0].y, resting.y, 1.0);
}

#[test]
fn a_toss_throws_each_view_its_own_way() {
    // Far enough apart that they don't touch as they fly.
    let mut world = World::new(&[
        frame(20.0, 740.0, 60.0, 60.0),
        frame(170.0, 740.0, 60.0, 60.0),
        frame(320.0, 740.0, 60.0, 60.0),
    ]);
    world.settle();
    let resting = world.poses();

    world.toss();
    world.run(0.1);

    let poses = world.poses();
    for (index, pose) in poses.iter().enumerate() {
        for other in &poses[index + 1..] {
            assert!((pose.y - other.y).abs() > 5.0, "two views rose alike: {poses:?}");
        }
    }
    let moved_sideways = poses
        .iter()
        .zip(&resting)
        .any(|(pose, rest)| (pose.x - rest.x).abs() > 5.0);
    assert!(moved_sideways, "no view went sideways: {poses:?}");
}

#[test]
fn a_black_hole_pulls_views_to_it_even_straight_up() {
    let mut world = view_on_the_floor();

    world.attract(200.0, 300.0);
    world.run(1.5);

    let pose = world.poses()[0];
    let distance = (200.0 + pose.x - 200.0).hypot(770.0 + pose.y - 300.0);
    assert!(distance < 80.0, "it's {distance} points from the hole");
}

#[test]
fn a_black_hole_swirls_views_round_it_clockwise() {
    // Without gravity, a view left of the hole is pulled right, and swirls up as it goes.
    let mut world = World::new(&[frame(20.0, 370.0, 60.0, 60.0)]);
    world.set_gravity_scale(0.0);

    world.attract(350.0, 400.0);
    world.run(0.2);

    let pose = world.poses()[0];
    assert!(pose.x > 50.0, "it went {} to the right", pose.x);
    assert!(pose.y < -10.0, "it went {} down", pose.y);
}

#[test]
fn views_spiral_into_a_black_hole_and_come_to_rest_at_its_centre() {
    let mut world = World::new(&[frame(20.0, 370.0, 60.0, 60.0)]);
    world.set_gravity_scale(0.0);

    world.attract(350.0, 400.0);
    world.run(6.0);
    let settled = world.poses()[0];
    world.run(0.05);

    // It circles ever closer, and the pull fading at the centre lets it stop there instead of jittering across.
    let pose = world.poses()[0];
    let distance = (50.0 + pose.x - 350.0).hypot(pose.y);
    let moved = (pose.x - settled.x).hypot(pose.y - settled.y);
    assert!(distance < 15.0, "it's {distance} points from the hole");
    assert!(moved < 1.0, "it's still moving {moved} points in a few frames");
}

#[test]
fn views_fall_again_once_the_black_hole_goes() {
    let mut world = view_on_the_floor();
    let resting = world.poses()[0];
    world.attract(200.0, 300.0);
    world.run(1.0);

    world.stop_attracting();
    world.settle();

    assert_near(world.poses()[0].y, resting.y, 1.0);
}

/// How far a view lying on the floor rolls in three seconds once the phone tilts a little to the right: about 24
/// degrees, short of where a square view would slide or tip over.
fn distance_rolled(view: GravityFrame) -> f32 {
    let mut world = World::new(&[view]);
    world.settle();

    world.set_gravity(0.45, 1.0);
    world.run(3.0);

    world.poses()[0].x
}

#[test]
fn a_square_view_stays_put_on_a_slight_tilt() {
    assert_near(distance_rolled(frame(170.0, 740.0, 60.0, 60.0)), 0.0, 2.0);
}

#[test]
fn a_round_view_rolls_down_a_slight_tilt() {
    assert!(
        distance_rolled(rounded(170.0, 740.0, 60.0, 60.0, 30.0)) > 100.0,
        "it stayed put"
    );
}

#[test]
fn a_view_with_very_rounded_corners_tumbles_down_a_slight_tilt() {
    // Its flat bottom is 20 points wide, and its centre 30 points up, so a tilt past a third tips it over.
    assert!(
        distance_rolled(rounded(170.0, 740.0, 60.0, 60.0, 20.0)) > 100.0,
        "it stayed put"
    );
}

#[test]
fn a_view_with_slightly_rounded_corners_stays_put_like_a_square_one() {
    assert_near(distance_rolled(rounded(170.0, 740.0, 60.0, 60.0, 5.0)), 0.0, 2.0);
}

#[test]
fn a_corner_radius_past_half_the_view_makes_it_round() {
    assert!(
        distance_rolled(rounded(170.0, 740.0, 60.0, 60.0, 999.0)) > 100.0,
        "it stayed put"
    );
}

/// How far a tall view standing on its end, 40 points wide and 120 tall, has turned after three seconds.
fn turn_of_tall_view(corner_radius: f32) -> f32 {
    let mut world = World::new(&[rounded(180.0, 680.0, 40.0, 120.0, corner_radius)]);

    world.run(3.0);

    world.poses()[0].angle.abs()
}

#[test]
fn a_tall_box_stands_on_its_end() {
    assert!(turn_of_tall_view(0.0) < 0.1, "it fell over");
}

#[test]
fn a_tall_pill_topples_off_its_round_end() {
    assert_near(turn_of_tall_view(20.0), std::f32::consts::FRAC_PI_2, 0.1);
}

/// A view 200 points wide and 40 tall, with its centre at (200, 120), pinned 10 points from its left end.
fn pinned_view() -> World {
    let mut world = World::new(&[frame(100.0, 100.0, 200.0, 40.0)]);
    world.pin(0, 110.0, 120.0);
    world
}

#[test]
fn a_pinned_view_swings_down_and_comes_to_rest_hanging_from_its_pin() {
    let mut world = pinned_view();

    world.run(8.0);

    // Turned a quarter clockwise, with its centre 90 points straight below the pin.
    let pose = world.poses()[0];
    assert_near(pose.x, -90.0, 2.0);
    assert_near(pose.y, 90.0, 2.0);
    assert_near(pose.angle, std::f32::consts::FRAC_PI_2, 0.05);
}

#[test]
fn a_view_pinned_at_two_points_holds_still_whatever_hits_it() {
    let mut world = pinned_view();

    world.pin(0, 290.0, 120.0);
    world.blast(200.0, 200.0);
    world.run(2.0);

    let pose = world.poses()[0];
    assert_near(pose.x, 0.0, 1.0);
    assert_near(pose.y, 0.0, 1.0);
    assert_near(pose.angle, 0.0, 0.01);
}

#[test]
fn unpinning_takes_every_pin_out() {
    let mut world = pinned_view();
    world.pin(0, 290.0, 120.0);

    world.unpin(0);
    world.settle();

    assert!(world.poses()[0].y > 600.0, "it's still hanging");
}

#[test]
fn an_unpinned_view_falls_to_the_floor() {
    let mut world = pinned_view();
    world.run(2.0);

    world.unpin(0);
    world.settle();

    assert!(world.poses()[0].y > 600.0, "it's still hanging");
}

#[test]
fn unpinning_a_view_without_a_pin_leaves_it_as_it_is() {
    let mut world = pinned_view();
    world.unpin(0);
    world.unpin(0);

    world.settle();

    assert!(world.poses()[0].y > 600.0, "it's still hanging");
}

#[test]
fn a_finger_can_swing_a_pinned_view_round_its_pin() {
    let mut world = pinned_view();
    world.run(8.0);

    // Hanging down, it's held at its far end and lifted up and over to the right of the pin.
    world.grab(0, 110.0, 300.0);
    world.drag(300.0, 120.0);
    world.run(2.0);

    // Its centre stays 90 points from the pin, out to the right of it now.
    let pose = world.poses()[0];
    assert_near(pose.x, 0.0, 6.0);
    assert_near(pose.y, 0.0, 6.0);
}

#[test]
fn a_view_pinned_through_its_centre_mid_fall_stops_where_the_pin_went_in() {
    let mut world = World::new(&[frame(100.0, 100.0, 200.0, 40.0)]);
    world.run(0.3);
    let falling = world.poses()[0];

    world.pin(0, 200.0 + falling.x, 120.0 + falling.y);
    world.run(2.0);

    let pose = world.poses()[0];
    assert!(falling.y > 50.0, "it hadn't fallen far yet");
    assert_near(pose.x, falling.x, 1.0);
    assert_near(pose.y, falling.y, 1.0);
}

/// A bar pinned 10 points in from its left end, and a box joined to it 10 points in from its right end, where the two
/// overlap.
fn chain() -> World {
    let mut world = World::new(&[frame(100.0, 100.0, 200.0, 20.0), frame(280.0, 110.0, 40.0, 40.0)]);
    world.pin(0, 110.0, 110.0);
    world.join(1, 0, 290.0, 110.0);
    world
}

#[test]
fn a_view_joined_to_a_pinned_one_hangs_below_it() {
    let mut world = chain();

    world.run(10.0);

    // The bar hangs from its pin, so the joint is 180 points below it, and the box's centre is 22 points straight
    // below the joint, as far as it was from the joint to begin with.
    let pose = world.poses()[1];
    assert_near(pose.x, 110.0 - 300.0, 3.0);
    assert_near(pose.y, 110.0 + 180.0 + 500_f32.sqrt() - 130.0, 3.0);
}

#[test]
fn unpinning_a_joined_view_takes_it_off_the_view_it_hangs_from() {
    let mut world = chain();
    world.run(10.0);

    world.unpin(1);
    world.run(10.0);

    let [bar, joined] = [world.poses()[0], world.poses()[1]];
    assert!(joined.y > 600.0, "it's still hanging");
    // The bar still hangs from its own pin, its centre 90 points below it.
    assert_near(bar.x, 110.0 - 200.0, 3.0);
    assert_near(bar.y, 110.0 + 90.0 - 110.0, 3.0);
}

#[test]
fn views_joined_at_two_points_fall_as_one_without_pushing_each_other_apart() {
    let mut world = World::new(&[frame(150.0, 150.0, 100.0, 40.0), frame(150.0, 150.0, 100.0, 40.0)]);
    world.join(0, 1, 150.0, 170.0);
    world.join(0, 1, 250.0, 170.0);

    world.settle();

    let [first, second] = [world.poses()[0], world.poses()[1]];
    assert!(first.y > 500.0, "they never fell");
    assert_near(second.x, first.x, 1.0);
    assert_near(second.y, first.y, 1.0);
    assert_near(second.angle, first.angle, 0.02);
}

/// A seesaw pinned through its middle, with a box near the pivot on its right and another far out on its left.
fn seesaw() -> World {
    let mut world = World::new(&[
        frame(50.0, 400.0, 300.0, 20.0),
        frame(230.0, 360.0, 40.0, 40.0),
        frame(70.0, 360.0, 40.0, 40.0),
    ]);
    world.pin(0, 200.0, 410.0);
    world
}

#[test]
fn views_as_dense_as_each_other_tip_a_seesaw_towards_the_one_further_out() {
    let mut world = seesaw();

    world.run(1.0);

    assert!(world.poses()[0].angle < -0.2, "it didn't tip to the left");
}

#[test]
fn a_dense_view_outweighs_a_light_one_further_out() {
    let mut world = seesaw();

    world.set_density(1, 10.0);
    world.run(1.0);

    assert!(world.poses()[0].angle > 0.2, "it didn't tip to the right");
}

/// A view in mid-air, which starts turning with the spin every view starts with.
fn falling_view() -> World {
    World::new(&[frame(150.0, 100.0, 100.0, 40.0)])
}

#[test]
fn a_view_turns_as_it_falls_with_the_spin_it_starts_with() {
    let mut world = falling_view();

    world.run(0.3);

    assert!(world.poses()[0].angle.abs() > 0.03, "it didn't turn");
}

#[test]
fn a_steadied_view_falls_without_turning() {
    let mut world = falling_view();

    world.steady();
    world.run(0.3);

    assert_near(world.poses()[0].angle, 0.0, 0.001);
}

#[test]
fn steadying_a_tossed_view_takes_its_speed_away() {
    let mut world = falling_view();
    world.toss();

    world.steady();
    world.run(0.1);

    assert!(world.poses()[0].y > 0.0, "it flew up");
}

/// A 40-point box in a sling, with its centre at (180, 420), far enough from the walls to be pulled back a long way.
fn slung_view() -> World {
    let mut world = World::new(&[frame(160.0, 400.0, 40.0, 40.0)]);
    world.sling(0);
    world
}

/// Pulls the slung view's centre back by `(x, y)` points, waits for it to get there, and lets go.
fn pull_and_let_go(world: &mut World, x: f32, y: f32) {
    world.grab(0, 180.0, 420.0);
    world.drag(180.0 + x, 420.0 + y);
    world.run(0.5);
    world.release();
}

#[test]
fn a_slung_view_stays_where_it_sat() {
    let mut world = slung_view();

    world.run(2.0);

    let pose = world.poses()[0];
    assert_near(pose.x, 0.0, 1.0);
    assert_near(pose.y, 0.0, 1.0);
    assert!(world.is_sling_loaded());
}

#[test]
fn a_slung_view_pulled_back_and_let_go_flies_off_the_other_way() {
    let mut world = slung_view();

    pull_and_let_go(&mut world, -60.0, 60.0);
    world.run(0.15);

    // Pulled down to the left, it flies up to the right, past where it sat.
    let pose = world.poses()[0];
    assert!(pose.x > 20.0, "it didn't fly right: {pose:?}");
    assert!(pose.y < 20.0, "it didn't fly up: {pose:?}");
    assert!(!world.is_sling_loaded());
}

#[test]
fn pulling_a_sling_back_further_throws_a_view_faster() {
    let flight = |pull: f32| {
        let mut world = slung_view();
        pull_and_let_go(&mut world, -pull, 0.0);
        let start = world.poses()[0].x;
        world.run(0.1);
        world.poses()[0].x - start
    };

    let [short, long] = [flight(40.0), flight(100.0)];

    assert!(short > 10.0, "a short pull threw it nowhere: {short}");
    assert!(long > short * 2.0, "a long pull threw it {long}, a short one {short}");
}

#[test]
fn a_slung_view_let_go_near_where_it_sat_goes_back_into_the_sling() {
    let mut world = slung_view();

    pull_and_let_go(&mut world, -5.0, 3.0);
    world.run(2.0);

    let pose = world.poses()[0];
    assert_near(pose.x, 0.0, 1.0);
    assert_near(pose.y, 0.0, 1.0);
    assert!(world.is_sling_loaded());
}

#[test]
fn a_sling_throws_only_once() {
    let mut world = slung_view();
    pull_and_let_go(&mut world, -60.0, 0.0);
    world.settle();
    let landed = world.poses()[0];

    // Held where it landed and pulled back as far again, it's only let go, not thrown.
    let centre = (180.0 + landed.x, 420.0 + landed.y);
    world.grab(0, centre.0, centre.1);
    world.drag(centre.0 - 60.0, centre.1);
    world.run(0.5);
    world.release();
    let held = world.poses()[0];
    world.run(0.1);

    // Thrown, it would fly back up towards where it sat in the sling; let go, it just falls.
    let pose = world.poses()[0];
    assert!(pose.y > held.y, "it was thrown up");
    assert!((pose.x - held.x).abs() < 5.0, "it was thrown sideways");
}

#[test]
fn unpinning_a_slung_view_lets_it_fall_out_of_the_sling() {
    let mut world = slung_view();

    world.unpin(0);
    world.settle();

    assert!(world.poses()[0].y > 300.0, "it's still in the sling");
    assert!(!world.is_sling_loaded());
}

#[test]
fn slinging_another_view_lets_the_first_one_fall() {
    let mut world = World::new(&[frame(60.0, 400.0, 40.0, 40.0), frame(260.0, 400.0, 40.0, 40.0)]);
    world.sling(0);

    world.sling(1);
    world.settle();

    let [first, second] = [world.poses()[0], world.poses()[1]];
    assert!(first.y > 300.0, "the first is still in the sling");
    assert_near(second.y, 0.0, 1.0);
}

/// A throw's fields, read back from its bytes as the wire format lays them out.
#[derive(Debug)]
struct Throw {
    index: u32,
    count: u32,
    along: f32,
    outward: f32,
    sideways: f32,
    angle: f32,
    spin: f32,
}

fn word(bytes: &[u8; GRAVITY_THROW_SIZE], index: usize) -> [u8; 4] {
    let start = index * 4;
    [bytes[start], bytes[start + 1], bytes[start + 2], bytes[start + 3]]
}

fn read_throw(bytes: &[u8; GRAVITY_THROW_SIZE]) -> Throw {
    assert_eq!(&bytes[..4], b"GTH2", "a throw starts with its magic");
    let float = |index| f32::from_le_bytes(word(bytes, index));
    Throw {
        index: u32::from_le_bytes(word(bytes, 1)),
        count: u32::from_le_bytes(word(bytes, 2)),
        along: float(3),
        outward: float(4),
        sideways: float(5),
        angle: float(6),
        spin: float(7),
    }
}

fn throw_bytes(throw: &Throw) -> [u8; GRAVITY_THROW_SIZE] {
    let words = [
        *b"GTH2",
        throw.index.to_le_bytes(),
        throw.count.to_le_bytes(),
        throw.along.to_le_bytes(),
        throw.outward.to_le_bytes(),
        throw.sideways.to_le_bytes(),
        throw.angle.to_le_bytes(),
        throw.spin.to_le_bytes(),
    ];
    let mut bytes = [0; GRAVITY_THROW_SIZE];
    for (chunk, word) in bytes.chunks_exact_mut(4).zip(words) {
        chunk.copy_from_slice(&word);
    }
    bytes
}

/// A throw of the only view of a fall, 4 centimetres along the edge, which is above the floor on a side edge, going out
/// at `outward` centimetres a second.
fn level_throw(outward: f32) -> Throw {
    Throw {
        index: 0,
        count: 1,
        along: 4.0,
        outward,
        sideways: 0.0,
        angle: 0.0,
        spin: 0.0,
    }
}

/// A view laid out off the screen to the left, where a phone keeps the views the other one throws it, with its left
/// edge open onto that phone, 50 points a centimetre and `gap` centimetres away. Its centre starts at (-100, 400).
fn waiting_view(gap: f32) -> World {
    let mut world = World::new(&[frame(-130.0, 370.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_LEFT, 50.0, gap);
    world
}

#[test]
fn a_view_slid_out_through_the_open_edge_is_thrown_once_and_flies_off_the_screen() {
    let mut world = World::new(&[frame(170.0, 370.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_RIGHT, 60.0, 1.0);
    world.set_gravity(1.0, 0.0);

    world.settle();

    assert_eq!(
        world.take_throw().map(|(edge, _)| edge),
        Some(GRAVITY_EDGE_RIGHT),
        "it wasn't thrown"
    );
    assert!(world.take_throw().is_none(), "it was thrown twice");
    // Its centre started at 200, so its left edge is past the screen's right edge at 400 once it's moved 230.
    assert!(world.poses()[0].x > 230.0, "it's still on the screen");
}

#[test]
fn the_walls_that_stay_closed_still_hold_views_in() {
    let mut world = World::new(&[frame(170.0, 370.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_RIGHT, 60.0, 1.0);
    world.set_gravity(-1.0, 0.0);

    world.settle();

    assert_near(world.poses()[0].x, -170.0, 1.0);
    assert!(world.take_throw().is_none());
}

#[test]
fn a_view_dragged_out_through_the_open_edge_is_let_go_and_thrown_with_where_and_how_it_went() {
    let mut world = World::new(&[frame(20.0, 740.0, 60.0, 60.0), frame(300.0, 740.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_RIGHT, 60.0, 1.0);
    world.settle();

    world.grab(1, 330.0, 770.0);
    world.drag(600.0, 770.0);
    world.run(1.0);
    // Dragged back, a view let go doesn't follow.
    world.drag(200.0, 770.0);
    world.run(1.0);

    let throw = read_throw(&world.take_throw().expect("it wasn't thrown").1);
    assert_eq!((throw.index, throw.count), (1, 2));
    // On the floor, its centre was 30 points up: half a centimetre at 60 points a centimetre.
    assert_near(throw.along, 0.5, 0.1);
    assert!(throw.outward > 0.0, "it wasn't going out");
    assert!(
        [throw.sideways, throw.angle, throw.spin]
            .iter()
            .all(|number| number.is_finite()),
        "{throw:?}"
    );
    assert!(world.poses()[1].x > 100.0, "it came back on the screen");
    assert_near(world.poses()[0].x, 0.0, 1.0);
}

#[test]
fn views_beyond_the_open_edge_when_it_opens_wait_there_without_moving() {
    let mut world = waiting_view(1.0);

    let is_moving = world.advance(FRAME);
    world.run(1.0);

    assert!(!is_moving, "a waiting view keeps the world awake");
    assert_eq!(world.poses()[0], GravityPose::default());
    assert!(world.take_throw().is_none());
}

#[test]
fn a_caught_view_comes_in_through_the_open_edge_where_it_left_the_other_screen() {
    let mut world = waiting_view(2.0);

    assert!(world.catch(GRAVITY_EDGE_LEFT, &throw_bytes(&level_throw(40.0))));

    // Its centre is 2 centimetres, 100 points, left of the screen, as the other screen's edge is, and 4 centimetres,
    // 200 points, above the floor at 800. It started at (-100, 400).
    let pose = world.poses()[0];
    assert_near(pose.x, 0.0, 0.01);
    assert_near(pose.y, 200.0, 0.01);
}

#[test]
fn a_caught_view_moves_in_at_the_throws_speed_in_this_screens_points() {
    let mut world = waiting_view(0.0);
    world.set_gravity_scale(0.0);
    world.catch(
        GRAVITY_EDGE_LEFT,
        &throw_bytes(&Throw {
            sideways: 10.0,
            ..level_throw(40.0)
        }),
    );
    let caught = world.poses()[0];

    world.advance(FRAME);

    // 40 centimetres a second in and 10 up, at 50 points a centimetre: 2000 and 500 points a second.
    let pose = world.poses()[0];
    assert_near(pose.x - caught.x, 2000.0 * FRAME, 0.5);
    assert_near(pose.y - caught.y, -500.0 * FRAME, 0.5);
}

#[test]
fn a_view_caught_turned_and_spinning_comes_in_turned_and_spinning() {
    let mut world = waiting_view(0.0);
    world.set_gravity_scale(0.0);

    world.catch(
        GRAVITY_EDGE_LEFT,
        &throw_bytes(&Throw {
            angle: 0.5,
            spin: 3.0,
            ..level_throw(40.0)
        }),
    );
    let caught = world.poses()[0];
    world.advance(FRAME);

    assert_near(caught.angle, 0.5, 0.001);
    assert_near(world.poses()[0].angle - caught.angle, 3.0 * FRAME, 0.005);
}

#[test]
fn a_view_pushed_out_slowly_still_comes_all_the_way_in() {
    let mut world = waiting_view(0.0);
    world.set_gravity_scale(0.0);

    world.catch(GRAVITY_EDGE_LEFT, &throw_bytes(&level_throw(0.0)));
    world.run(0.5);

    // Its centre starts on the edge, at 0, and its right edge is on the screen once it's 30 points in.
    assert!(world.poses()[0].x > 130.0, "it stopped beyond the edge");
}

#[test]
fn a_view_caught_low_comes_in_on_the_floor_and_not_below_it() {
    let mut world = waiting_view(0.0);

    world.catch(
        GRAVITY_EDGE_LEFT,
        &throw_bytes(&Throw {
            along: -5.0,
            ..level_throw(40.0)
        }),
    );

    // Half its height above the floor at 800, at 770, from 400.
    assert_near(world.poses()[0].y, 370.0, 0.01);
}

#[test]
fn a_view_caught_is_not_thrown_straight_back_while_it_comes_in() {
    let mut world = waiting_view(1.0);

    world.catch(GRAVITY_EDGE_LEFT, &throw_bytes(&level_throw(40.0)));
    world.settle();

    assert!(world.take_throw().is_none(), "it was thrown back");
    // It came to rest on the screen: its centre between 30 and 370, from -100.
    let x = world.poses()[0].x - 100.0;
    assert!((30.0..=370.0).contains(&x), "it rests at {x}");
}

#[test]
fn a_view_thrown_from_one_phone_lands_on_the_other() {
    let mut thrower = World::new(&[frame(170.0, 370.0, 60.0, 60.0)]);
    thrower.open_edge(GRAVITY_EDGE_RIGHT, 60.0, 1.0);
    let mut catcher = waiting_view(1.0);
    thrower.set_gravity(1.0, 0.0);

    thrower.settle();
    let (edge, throw) = thrower.take_throw().expect("it wasn't thrown");
    let is_caught = catcher.catch(GRAVITY_EDGE_LEFT, &throw);
    catcher.set_gravity(1.0, 0.0);
    catcher.settle();

    // Tilted the same way, it slides across the other screen to its right wall: its centre at 370, from -100.
    assert_eq!(edge, GRAVITY_EDGE_RIGHT);
    assert!(is_caught);
    assert_near(catcher.poses()[0].x, 470.0, 1.0);
}

#[test]
fn throws_for_another_fall_and_bytes_that_arent_a_throw_are_left_alone() {
    let mut world = waiting_view(1.0);
    let mut not_a_throw = throw_bytes(&level_throw(40.0));
    not_a_throw[0] = b'X';

    let caught = [
        world.catch(
            GRAVITY_EDGE_LEFT,
            &throw_bytes(&Throw {
                count: 2,
                ..level_throw(40.0)
            }),
        ),
        world.catch(
            GRAVITY_EDGE_LEFT,
            &throw_bytes(&Throw {
                index: 1,
                count: 1,
                ..level_throw(40.0)
            }),
        ),
        world.catch(
            GRAVITY_EDGE_LEFT,
            &throw_bytes(&Throw {
                outward: f32::NAN,
                ..level_throw(40.0)
            }),
        ),
        world.catch(GRAVITY_EDGE_LEFT, &not_a_throw),
    ];

    assert_eq!(caught, [false; 4]);
    assert_eq!(world.poses()[0], GravityPose::default());
}

#[test]
fn a_fall_with_no_open_edge_catches_nothing() {
    let mut world = World::new(&[frame(170.0, 370.0, 60.0, 60.0)]);

    assert!(!world.catch(GRAVITY_EDGE_LEFT, &throw_bytes(&level_throw(40.0))));
    assert_eq!(world.poses()[0], GravityPose::default());
}

#[test]
fn a_thrown_view_flies_on_off_the_screen_even_if_the_phone_tilts_back() {
    let mut world = World::new(&[frame(170.0, 370.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_RIGHT, 60.0, 1.0);
    // Barely tilted, it drifts out slowly, so pulled back it would stop well before it's off the screen.
    world.set_gravity(0.05, 0.0);
    let frames = (0..600)
        .take_while(|_| world.take_throw().is_none() && world.advance(FRAME))
        .count();
    assert!(frames < 600, "it wasn't thrown");

    world.set_gravity(-1.0, 0.0);
    world.settle();

    assert!(world.poses()[0].x > 230.0, "it came back on the screen");
}

#[test]
fn a_view_dragged_out_and_thrown_back_is_no_longer_held_by_the_finger() {
    let mut world = World::new(&[frame(20.0, 740.0, 60.0, 60.0), frame(300.0, 740.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_RIGHT, 60.0, 1.0);
    world.settle();
    world.grab(1, 330.0, 770.0);
    world.drag(600.0, 770.0);
    world.run(1.0);
    assert!(world.take_throw().is_some(), "it wasn't thrown");

    // The other phone tosses it gently back, while the finger is still out past the edge.
    world.catch(
        GRAVITY_EDGE_RIGHT,
        &throw_bytes(&Throw {
            index: 1,
            count: 2,
            ..level_throw(5.0)
        }),
    );
    world.settle();

    assert!(world.take_throw().is_none(), "the finger pulled it out again");
}

/// A view laid out off the screen above it, with `edge` open, 50 points a centimetre and `gap` centimetres away. Its
/// centre starts at (200, -100).
fn view_waiting_above(edge: u32, gap: f32) -> World {
    let mut world = World::new(&[frame(170.0, -130.0, 60.0, 60.0)]);
    world.open_edge(edge, 50.0, gap);
    world
}

/// A view laid out off the screen below it, with its floor open, 50 points a centimetre and 1 centimetre away. Its
/// centre starts at (200, 900).
fn view_waiting_below() -> World {
    let mut world = World::new(&[frame(170.0, 870.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_BOTTOM, 50.0, 1.0);
    world
}

#[test]
fn a_view_pulled_up_through_the_open_top_is_thrown_with_where_along_the_top_it_went() {
    let mut world = World::new(&[frame(250.0, 370.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_TOP, 60.0, 1.0);
    world.set_gravity(0.0, -1.0);

    world.settle();

    let (edge, bytes) = world.take_throw().expect("it wasn't thrown");
    let throw = read_throw(&bytes);
    assert_eq!(edge, GRAVITY_EDGE_TOP);
    // Its centre was at 280, 80 points right of the middle of the top: 1.33 centimetres at 60 points a centimetre.
    assert_near(throw.along, 80.0 / 60.0, 0.1);
    assert!(throw.outward > 0.0, "it wasn't going out");
    // Its bottom edge is above the screen once it has moved up 430.
    assert!(world.poses()[0].y < -430.0, "it's still on the screen");
}

#[test]
fn views_fall_out_through_an_open_floor() {
    let mut world = World::new(&[frame(170.0, 370.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_BOTTOM, 60.0, 1.0);

    world.settle();

    let (edge, bytes) = world.take_throw().expect("it didn't fall out");
    assert_eq!(edge, GRAVITY_EDGE_BOTTOM);
    assert_near(read_throw(&bytes).along, 0.0, 0.1);
    // Its top edge is below the screen once it has moved down 430.
    assert!(world.poses()[0].y > 430.0, "it's still on the screen");
}

#[test]
fn each_view_is_thrown_through_the_open_edge_it_went_out_of() {
    let mut world = World::new(&[frame(20.0, 740.0, 60.0, 60.0), frame(320.0, 740.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_LEFT, 60.0, 1.0);
    world.open_edge(GRAVITY_EDGE_RIGHT, 60.0, 1.0);
    world.settle();

    world.grab(0, 50.0, 770.0);
    world.drag(-200.0, 770.0);
    world.run(1.0);
    world.grab(1, 350.0, 770.0);
    world.drag(600.0, 770.0);
    world.run(1.0);

    let throws = [world.take_throw(), world.take_throw()]
        .map(|throw| throw.map(|(edge, bytes)| (edge, read_throw(&bytes).index)));
    assert_eq!(throws, [Some((GRAVITY_EDGE_LEFT, 0)), Some((GRAVITY_EDGE_RIGHT, 1))]);
}

#[test]
fn a_view_caught_through_the_top_comes_in_where_it_left_the_other_screen() {
    let mut world = view_waiting_above(GRAVITY_EDGE_TOP, 2.0);

    let is_caught = world.catch(
        GRAVITY_EDGE_TOP,
        &throw_bytes(&Throw {
            along: 1.0,
            ..level_throw(40.0)
        }),
    );

    // Its centre is 2 centimetres, 100 points, above the screen, and 1 centimetre, 50 points, right of the middle of
    // the top at 200. It started at (200, -100).
    assert!(is_caught);
    let pose = world.poses()[0];
    assert_near(pose.x, 50.0, 0.01);
    assert_near(pose.y, 0.0, 0.01);
}

#[test]
fn a_view_caught_through_the_top_moves_in_and_along_at_the_throws_speed() {
    let mut world = view_waiting_above(GRAVITY_EDGE_TOP, 0.0);
    world.set_gravity_scale(0.0);
    world.catch(
        GRAVITY_EDGE_TOP,
        &throw_bytes(&Throw {
            along: 0.0,
            sideways: 10.0,
            ..level_throw(40.0)
        }),
    );
    let caught = world.poses()[0];

    world.advance(FRAME);

    // 40 centimetres a second down into the screen and 10 to the right, at 50 points a centimetre.
    let pose = world.poses()[0];
    assert_near(pose.y - caught.y, 2000.0 * FRAME, 0.5);
    assert_near(pose.x - caught.x, 500.0 * FRAME, 0.5);
}

#[test]
fn a_view_caught_through_the_top_comes_in_between_the_side_walls() {
    let mut world = view_waiting_above(GRAVITY_EDGE_TOP, 0.0);

    world.catch(
        GRAVITY_EDGE_TOP,
        &throw_bytes(&Throw {
            along: 10.0,
            ..level_throw(40.0)
        }),
    );

    // Half its width inside the right wall at 400, at 370, from 200.
    assert_near(world.poses()[0].x, 170.0, 0.01);
}

#[test]
fn a_view_caught_through_the_floor_too_slowly_to_rise_in_falls_back_out() {
    let mut world = view_waiting_below();

    world.catch(GRAVITY_EDGE_BOTTOM, &throw_bytes(&level_throw(5.0)));
    world.settle();

    assert_eq!(world.take_throw().map(|(edge, _)| edge), Some(GRAVITY_EDGE_BOTTOM));
}

#[test]
fn a_view_caught_through_the_floor_fast_enough_rises_onto_the_screen() {
    let mut world = view_waiting_below();

    world.catch(GRAVITY_EDGE_BOTTOM, &throw_bytes(&level_throw(20.0)));
    let highest = (0..60)
        .map(|_| {
            world.advance(FRAME);
            world.poses()[0].y
        })
        .fold(f32::INFINITY, f32::min);

    // Its top edge, 30 points above its centre, is on the screen once its centre is above 830, from 900.
    assert!(highest < -100.0, "it rose only to {highest}");
}

#[test]
fn a_throw_through_an_edge_that_isnt_open_is_left_alone() {
    let mut world = waiting_view(1.0);

    assert!(!world.catch(GRAVITY_EDGE_RIGHT, &throw_bytes(&level_throw(40.0))));
    assert_eq!(world.poses()[0], GravityPose::default());
}

#[test]
fn views_laid_out_off_the_screen_wait_once_any_edge_opens() {
    // Off to the left, with only the top open.
    let mut world = World::new(&[frame(-130.0, 370.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_TOP, 50.0, 1.0);

    world.run(1.0);

    assert_eq!(world.poses()[0], GravityPose::default());
    assert!(world.take_throw().is_none());
}

#[test]
fn a_view_falling_out_at_a_slant_keeps_moving_sideways_as_it_leaves() {
    let mut world = World::new(&[frame(20.0, 370.0, 60.0, 60.0)]);
    world.open_edge(GRAVITY_EDGE_BOTTOM, 60.0, 1.0);
    world.set_gravity(0.5, 1.0);
    let frames = (0..600)
        .take_while(|_| world.advance(FRAME) && world.take_throw().is_none())
        .count();
    assert!(frames < 600, "it wasn't thrown");
    let thrown = world.poses()[0];

    world.run(0.1);

    assert!(world.poses()[0].x > thrown.x + 1.0, "it stopped moving right");
}
