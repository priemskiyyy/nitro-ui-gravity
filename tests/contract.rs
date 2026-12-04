//! The C ABI's contract, tested only through the functions Swift calls.

use std::ptr;

use gravity_core::{
    GravityFrame, GravityPose, GravityWorld, gravity_world_advance, gravity_world_create, gravity_world_destroy,
    gravity_world_set_gravity, gravity_world_write_poses,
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
    GravityFrame { x, y, width, height }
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
