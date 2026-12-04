internal import CoreGraphics
internal import GravityCore
internal import QuartzCore

/// A GravityCore world, destroyed with this object. Every call crosses into Rust once, whatever the number of views.
final class PhysicsWorld {
  /// Roughly what Rapier keeps for one body and its collider, for `memorySize`.
  static let approximateBytesPerBody = 2_048

  private let world: OpaquePointer

  /// A world `size` points large, with a body for each of `frames`, in the same coordinates.
  init(size: CGSize, frames: [CGRect]) {
    let frames = frames.map(GravityFrame.init)
    world = frames.withUnsafeBufferPointer { frames in
      gravity_world_create(Float(size.width), Float(size.height), frames.baseAddress, frames.count)
    }
  }

  deinit {
    gravity_world_destroy(world)
  }

  /// Points gravity along `direction`, in units of full gravity on the screen's axes.
  func setGravity(_ direction: CGVector) {
    gravity_world_set_gravity(world, Float(direction.dx), Float(direction.dy))
  }

  /// Sets how strongly gravity pulls, as a share of its usual strength.
  func setGravityScale(_ scale: Double) {
    gravity_world_set_gravity_scale(world, Float(scale))
  }

  /// Sets the pull of the phone's own motion, in units of full gravity on the screen's axes.
  func setJolt(_ jolt: CGVector) {
    gravity_world_set_jolt(world, Float(jolt.dx), Float(jolt.dy))
  }

  /// Sets the share of its speed a view keeps when it bounces, from 0 to 1.
  func setBounciness(_ bounciness: Double) {
    gravity_world_set_bounciness(world, Float(bounciness))
  }

  /// Adds a body for each of `frames`, in the world's coordinates. Their poses come after the others'.
  func add(frames: [CGRect]) {
    let frames = frames.map(GravityFrame.init)
    frames.withUnsafeBufferPointer { frames in
      gravity_world_add(world, frames.baseAddress, frames.count)
    }
  }

  /// Holds the view at `index` by `point`, letting go of any other.
  func grab(viewAt index: Int, by point: CGPoint) {
    gravity_world_grab(world, index, Float(point.x), Float(point.y))
  }

  /// Moves the finger holding a view to `point`.
  func drag(to point: CGPoint) {
    gravity_world_drag(world, Float(point.x), Float(point.y))
  }

  /// Lets go of the view held, which keeps its speed.
  func release() {
    gravity_world_release(world)
  }

  /// Pushes every view away from `point`, harder the nearer it is.
  func blast(at point: CGPoint) {
    gravity_world_blast(world, Float(point.x), Float(point.y))
  }

  /// The hardest impact in the last advance, in points per second, or 0 if none was hard enough to feel.
  var impact: Float {
    gravity_world_impact(world)
  }

  /// Simulates `seconds` more, and returns whether any view is still moving.
  func advance(by seconds: CFTimeInterval) -> Bool {
    gravity_world_advance(world, Float(seconds))
  }

  /// Writes each view's pose into `poses`, which must have one slot per view.
  func writePoses(into poses: inout [GravityPose]) {
    poses.withUnsafeMutableBufferPointer { poses in
      gravity_world_write_poses(world, poses.baseAddress, poses.count)
    }
  }
}
