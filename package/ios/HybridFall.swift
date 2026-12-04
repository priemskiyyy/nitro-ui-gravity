internal import GravityCore
internal import NitroModules
internal import QuartzCore
internal import UIKit

/// Views falling under physics: a world with a body for each, stepped once a display frame, until they're restored.
final class HybridFall: HybridFallSpec {
  private let views: [FallingView]
  private let world: PhysicsWorld
  /// Where each view has gone, written by the world every frame into the same storage.
  private var poses: [GravityPose]
  private var clock: FrameClock?
  /// Whether anything moved in the last frame. Once nothing has, poses stay as they are until gravity changes.
  private var isMoving = true
  /// The promise of the views' way back, once it has begun. Restoring again returns it.
  private var restoration: (any Promise<Void>)?

  init(views: [UIView], in window: UIWindow) throws {
    self.views = views.map(FallingView.init)
    world = PhysicsWorld(size: window.bounds.size, frames: views.map { $0.convert($0.bounds, to: window) })
    poses = Array(repeating: GravityPose(), count: views.count)
    try super.init()
    for view in self.views {
      view.lift()
    }
    DeviceMotion.shared.addUser()
    ActiveFalls.insert(self)
    let clock = FrameClock { [weak self] seconds in self?.advance(by: seconds) }
    clock.start()
    self.clock = clock
  }

  /// Whether `view` is one of the views falling here.
  func isDropping(_ view: UIView) -> Bool {
    views.contains { $0.view === view }
  }

  func restore() throws -> any Promise<Void> {
    dispatchPrecondition(condition: .onQueue(.main))
    if let restoration {
      return restoration
    }
    let promise = Promise_void.pending()
    restoration = promise
    clock?.stop()
    clock = nil
    UIView.animate(
      withDuration: 0.7,
      delay: 0,
      usingSpringWithDamping: 0.72,
      initialSpringVelocity: 0,
      options: [.allowUserInteraction, .beginFromCurrentState]
    ) {
      for view in self.views {
        view.returnToRest()
      }
    } completion: { _ in
      for view in self.views {
        view.land()
      }
      DeviceMotion.shared.removeUser()
      ActiveFalls.remove(self)
      promise.resolve()
    }
    return promise
  }

  /// The world's own memory, which JavaScript can't see: roughly what Rapier keeps for each body.
  var memorySize: Int {
    views.count * PhysicsWorld.approximateBytesPerBody
  }

  private func advance(by seconds: CFTimeInterval) {
    world.setGravity(DeviceMotion.shared.gravity)
    let wasMoving = isMoving
    isMoving = world.advance(by: seconds)
    if isMoving != wasMoving {
      clock?.rate = isMoving ? .moving : .resting
    }
    // The frame views come to rest in still draws them, since the steps that stopped them moved them a little.
    guard isMoving || wasMoving else {
      for view in views {
        view.followLayout()
      }
      return
    }
    world.writePoses(into: &poses)
    for (view, pose) in zip(views, poses) {
      view.move(to: pose)
    }
  }
}
