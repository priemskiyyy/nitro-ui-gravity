internal import CoreGraphics
internal import GravityCore
internal import QuartzCore

/// A GravityCore world, destroyed with this object. Every call crosses into Rust once, whatever the number of views.
final class PhysicsWorld {
  /// Roughly what Rapier keeps for one body and its collider, for `memorySize`.
  static let approximateBytesPerBody = 2_048

  private let world: OpaquePointer

  /// A world `size` points large, with a body for each of `frames`, in the same coordinates.
  init(size: CGSize, frames: [GravityFrame]) {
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
  func add(frames: [GravityFrame]) {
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

  /// Throws every view up into the air, each at its own speed.
  func toss() {
    gravity_world_toss(world)
  }

  /// Puts a black hole at `point`, or moves it there.
  func attract(to point: CGPoint) {
    gravity_world_attract(world, Float(point.x), Float(point.y))
  }

  /// Takes the black hole away.
  func stopAttracting() {
    gravity_world_stop_attracting(world)
  }

  /// Pins the view at `index` where `point` is now, so it swings round the pin and hangs from it.
  func pin(viewAt index: Int, at point: CGPoint) {
    gravity_world_pin(world, index, Float(point.x), Float(point.y))
  }

  /// Takes every pin out of the view at `index`, and every joint between it and another view.
  func unpin(viewAt index: Int) {
    gravity_world_unpin(world, index)
  }

  /// Joins the views at `first` and `second`, which must differ, where `point`, in the window's points, is now.
  func join(viewAt first: Int, toViewAt second: Int, at point: CGPoint) {
    gravity_world_join(world, first, second, Float(point.x), Float(point.y))
  }

  /// Stops every view where it is, without speed or spin.
  func steady() {
    gravity_world_steady(world)
  }

  /// Puts the view at `index` in the sling where it is now, and lets the one in it already fall out.
  func sling(viewAt index: Int) {
    gravity_world_sling(world, index)
  }

  /// Whether a view is in the sling, waiting to be thrown.
  var isSlingLoaded: Bool {
    gravity_world_is_sling_loaded(world)
  }

  /// Sets how heavy the view at `index` is for its size, as a share of the usual, finite and more than 0.
  func setDensity(_ density: Double, ofViewAt index: Int) {
    gravity_world_set_density(world, index, Float(density))
  }

  /// Sets how fast time passes in the world, as a share of real time, more than 0 and at most 1.
  func setTimeScale(_ scale: Double) {
    gravity_world_set_time_scale(world, Float(scale))
  }

  /// The hardest impact in the last advance, in points per second, and the index of the view it hit. Its speed is 0
  /// if none was hard enough to feel.
  var impact: GravityImpact {
    gravity_world_impact(world)
  }

  /// Simulates `seconds` more, and returns whether any view is still moving.
  func advance(by seconds: CFTimeInterval) -> Bool {
    gravity_world_advance(world, Float(seconds))
  }

  /// Opens the wall along `edge` onto another phone's screen, which starts `gap` centimetres beyond it, on this screen
  /// of `pointsPerCentimetre`. Once it's open, views going out through it are thrown, and views beyond it wait.
  func openEdge(_ edge: UInt32, pointsPerCentimetre: Double, gap: Double) {
    gravity_world_open_edge(world, edge, Float(pointsPerCentimetre), Float(gap))
  }

  /// The bytes of the oldest view thrown out through the open edge that haven't been taken, if any, to send to the
  /// other phone.
  func takeThrow() -> (edge: UInt32, bytes: [UInt8])? {
    var edge = UInt32.max
    var bytes = [UInt8](repeating: 0, count: Int(GRAVITY_THROW_SIZE))
    let wasTaken = bytes.withUnsafeMutableBufferPointer { bytes in
      // A buffer of a throw's size, never empty, always has an address.
      gravity_world_take_throw(world, &edge, bytes.baseAddress!)
    }
    return wasTaken ? (edge, bytes) : nil
  }

  /// Catches a throw from the phone beyond `edge`, `GRAVITY_THROW_SIZE` bytes, and returns whether a view came in.
  func catchThrow(_ bytes: [UInt8], through edge: UInt32) -> Bool {
    precondition(bytes.count == Int(GRAVITY_THROW_SIZE), "a throw is GRAVITY_THROW_SIZE bytes")
    return bytes.withUnsafeBufferPointer { bytes in
      gravity_world_catch(world, edge, bytes.baseAddress!)
    }
  }

  /// Writes each view's pose into `poses`, which must have one slot per view.
  func writePoses(into poses: inout [GravityPose]) {
    poses.withUnsafeMutableBufferPointer { poses in
      gravity_world_write_poses(world, poses.baseAddress, poses.count)
    }
  }
}
