internal import GravityCore
internal import NitroModules
internal import NitroUIRenderer
internal import QuartzCore
internal import UIKit

/// Views falling under physics: a world with a body for each, stepped once a display frame, until they're restored.
final class HybridFall: HybridFallSpec {
  private weak var window: UIWindow?
  private var views: [FallingView]
  private let world: PhysicsWorld
  /// Where each view has gone, written by the world every frame into the same storage.
  private var poses: [GravityPose]
  private var clock: FrameClock?
  private var grabGesture: GrabGesture?
  private var blackHoleGesture: BlackHoleGesture?
  private let haptics = ImpactHaptics()
  /// How fast time passes in the world, as a share of real time.
  private var timeScale: Float = 1
  private var soundVolume: Float = 0
  /// Whether this fall keeps the shared sound engine running, which it does while its sound is on.
  private var isUsingSounds = false
  /// Whether anything moved in the last frame. Once nothing has, poses stay as they are until something wakes the
  /// views.
  private var isMoving = true
  /// The promise of the views' way back, once it has begun. Restoring again returns it.
  private var restoration: (any Promise<Void>)?

  init(views: [UIView], in window: UIWindow) throws {
    self.window = window
    self.views = views.map(FallingView.init)
    world = PhysicsWorld(size: window.bounds.size, frames: views.map { $0.convert($0.bounds, to: window) })
    poses = Array(repeating: GravityPose(), count: views.count)
    try super.init()
    for view in self.views {
      view.lift()
    }
    DeviceMotion.shared.addUser()
    ActiveFalls.insert(self)
    grabGesture = GrabGesture(window: window, delegate: self)
    blackHoleGesture = BlackHoleGesture(window: window, delegate: self)
    let clock = FrameClock { [weak self] seconds in self?.advance(by: seconds) }
    clock.start()
    self.clock = clock
  }

  /// Whether `view` is one of the views falling here.
  func isDropping(_ view: UIView) -> Bool {
    views.contains { $0.view === view }
  }

  func add(views: [any HybridViewSpec]) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard restoration == nil else {
      throw RuntimeError("Views can't join a fall that's being restored.")
    }
    let added: [UIView] = views.map { $0.view }
    let window = try windowForDropping(added)
    guard window === self.window else {
      throw RuntimeError("Views can join only a fall in their own window.")
    }
    world.add(frames: added.map { $0.convert($0.bounds, to: window) })
    let falling = added.map(FallingView.init)
    for view in falling {
      view.lift()
    }
    self.views += falling
    poses += Array(repeating: GravityPose(), count: falling.count)
    wake()
  }

  func blast(x: Double, y: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard x.isFinite, y.isFinite else {
      throw RuntimeError("A blast needs a finite point.")
    }
    // Once the views are flying back, the world isn't stepped any more, so a blast moves nothing.
    world.blast(at: CGPoint(x: x, y: y))
    wake()
  }

  func toss() throws {
    dispatchPrecondition(condition: .onQueue(.main))
    world.toss()
    wake()
  }

  func setTimeScale(scale: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard scale > 0, scale <= 1 else {
      throw RuntimeError("Time's scale must be more than 0 and at most 1.")
    }
    timeScale = Float(scale)
    world.setTimeScale(scale)
  }

  func setSoundVolume(volume: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard (0...1).contains(volume) else {
      throw RuntimeError("Volume goes from 0 to 1.")
    }
    soundVolume = Float(volume)
    updateSoundUse()
  }

  func getFrameRate() throws -> Double {
    dispatchPrecondition(condition: .onQueue(.main))
    // The clock stops when the views start back.
    return clock?.frameRate ?? 0
  }

  func setGravityScale(scale: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard scale.isFinite, scale >= 0 else {
      throw RuntimeError("Gravity's scale must be a finite number, 0 or more.")
    }
    world.setGravityScale(scale)
    wake()
  }

  func setBounciness(bounciness: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard (0...1).contains(bounciness) else {
      throw RuntimeError("Bounciness goes from 0 to 1.")
    }
    world.setBounciness(bounciness)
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
    grabGesture?.remove()
    grabGesture = nil
    blackHoleGesture?.remove()
    blackHoleGesture = nil
    updateSoundUse()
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

  /// Keeps the shared sound engine running while this fall has its sound on and isn't being restored.
  private func updateSoundUse() {
    let shouldUseSounds = soundVolume > 0 && restoration == nil
    guard shouldUseSounds != isUsingSounds else {
      return
    }
    isUsingSounds = shouldUseSounds
    if shouldUseSounds {
      ImpactSounds.shared.addUser()
      return
    }
    ImpactSounds.shared.removeUser()
  }

  /// Simulates at full frame rate from the next frame, as something may have set views moving.
  private func wake() {
    isMoving = true
    clock?.rate = .moving
  }

  private func advance(by seconds: CFTimeInterval) {
    let motion = DeviceMotion.shared
    world.setGravity(motion.gravity)
    world.setJolt(motion.jolt)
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
    feel(world.impact)
    world.writePoses(into: &poses)
    for (view, pose) in zip(views, poses) {
      view.move(to: pose)
    }
  }

  /// Taps the phone and knocks for a hard impact, lower for a bigger view.
  private func feel(_ impact: GravityImpact) {
    guard impact.speed > 0 else {
      return
    }
    haptics.feel(impact.speed)
    if isUsingSounds {
      let size = views[impact.index].size
      ImpactSounds.shared.play(impact: impact.speed, size: size, volume: soundVolume, timeScale: timeScale)
    }
  }
}

extension HybridFall: GrabGestureDelegate {
  func indexOfView(at point: CGPoint) -> Int? {
    views.lastIndex { $0.contains(point) }
  }

  func grab(viewAt index: Int, by point: CGPoint) {
    world.grab(viewAt: index, by: point)
    wake()
  }

  func drag(to point: CGPoint) {
    world.drag(to: point)
  }

  func release() {
    world.release()
  }
}

extension HybridFall: BlackHoleGestureDelegate {
  func isEmptySpace(at point: CGPoint) -> Bool {
    guard indexOfView(at: point) == nil, let window else {
      return false
    }
    // Whatever is under the finger keeps the touch if it, or anything it's in, takes touches of its own.
    var view = window.hitTest(point, with: nil)
    while let current = view, current !== window {
      if current is UIControl || !(current.gestureRecognizers ?? []).isEmpty {
        return false
      }
      view = current.superview
    }
    return true
  }

  func attract(to point: CGPoint) {
    world.attract(to: point)
    wake()
  }

  func stopAttracting() {
    world.stopAttracting()
  }
}
