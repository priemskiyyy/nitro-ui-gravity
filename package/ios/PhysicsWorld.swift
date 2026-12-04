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
