internal import GravityCore
internal import NitroModules
internal import NitroUIRenderer
internal import QuartzCore
internal import UIKit

/// Views falling under physics: a world with a body for each, stepped once a display frame, until they're restored.
/// Every frame drawn while something moves is kept, so the fall can be rewound.
final class HybridFall: HybridFallSpec {
  /// How long views take to fly home when the fall is restored, and to settle into place after a rewind, in seconds.
  private static let restoreDuration = 0.7
  private static let settleDuration = 0.3

  private weak var window: UIWindow?
  private var views: [FallingView]
  private let world: PhysicsWorld
  /// Where each view has gone, written by the world every frame into the same storage.
  private var poses: [GravityPose]
  private var clock: FrameClock?
  private let history = PoseHistory()
  /// The clock that plays a rewind, while one plays.
  private var playback: FrameClock?
  private var grabGesture: GrabGesture?
  private var blackHoleGesture: BlackHoleGesture?
  /// The band drawn to the view in the sling, until the sling throws it or lets it fall.
  private var slingBand: SlingBand?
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
  /// The group views are thrown through, once an edge is open, until the fall is restored.
  private var group: HybridGroup?
  /// The id of the phone each open edge faces, by the edge as GravityCore numbers it.
  private var neighbours: [UInt32: String] = [:]

  init(views: [any HybridViewSpec], in window: UIWindow) throws {
    self.window = window
    let falling = views.map(FallingView.init)
    self.views = falling
    world = PhysicsWorld(size: window.bounds.size, frames: falling.map { $0.frame(in: window) })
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
    let falling = views.map(FallingView.init)
    world.add(frames: falling.map { $0.frame(in: window) })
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

  func pin(view: any HybridViewSpec, x: Double, y: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard x.isFinite, y.isFinite else {
      throw RuntimeError("A pin needs a finite point.")
    }
    let index = try index(of: view)
    guard let window else {
      return
    }
    // UIKit converts through the view's transform, so the point is found wherever the view has fallen to.
    world.pin(viewAt: index, at: views[index].view.convert(CGPoint(x: x, y: y), to: window))
    wake()
  }

  func unpin(view: any HybridViewSpec) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    world.unpin(viewAt: try index(of: view))
    wake()
  }

  func join(view: any HybridViewSpec, other: any HybridViewSpec, x: Double, y: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard x.isFinite, y.isFinite else {
      throw RuntimeError("A joint needs a finite point.")
    }
    let first = try index(of: view)
    let second = try index(of: other)
    guard first != second else {
      throw RuntimeError("A view can't be joined to itself.")
    }
    guard let window else {
      return
    }
    // The point is on the first view, found wherever it has fallen to, as a pin's is.
    world.join(viewAt: first, toViewAt: second, at: views[first].view.convert(CGPoint(x: x, y: y), to: window))
    wake()
  }

  func steady() throws {
    dispatchPrecondition(condition: .onQueue(.main))
    world.steady()
  }

  func sling(view: any HybridViewSpec) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    // Nothing would stretch or take away the band once the views start home.
    guard restoration == nil else {
      throw RuntimeError("A view can't go in the sling while the fall is being restored.")
    }
    let index = try index(of: view)
    let slung = views[index].view
    // A view on screen is always in another, if only the window.
    guard let container = slung.superview else {
      return
    }
    world.sling(viewAt: index)
    slingBand?.remove()
    slingBand = SlingBand(behind: slung, in: container)
    wake()
  }

  // Nothing moves until something hits the view, so a resting pile sleeps on.
  func setDensity(view: any HybridViewSpec, density: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard density.isFinite, density > 0 else {
      throw RuntimeError("A density must be a finite number more than 0.")
    }
    world.setDensity(density, ofViewAt: try index(of: view))
  }

  func setTimeScale(scale: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    // Rust keeps the scale as a 32-bit float, which a Double too small for one would reach as 0.
    let narrowedScale = Float(scale)
    guard narrowedScale > 0, narrowedScale <= 1 else {
      throw RuntimeError("Time's scale must be more than 0 and at most 1, as a 32-bit float.")
    }
    timeScale = narrowedScale
    world.setTimeScale(Double(narrowedScale))
  }

  func setSoundVolume(volume: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard (0...1).contains(volume) else {
      throw RuntimeError("Volume goes from 0 to 1.")
    }
    soundVolume = Float(volume)
    updateSoundUse()
  }

  func openEdge(edge: Edge, group: any HybridGroupSpec, phone: String, gap: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    guard restoration == nil else {
      throw RuntimeError("An edge can't open while the fall is being restored.")
    }
    guard neighbours[edge.core] == nil else {
      throw RuntimeError("An edge opens once.")
    }
    guard gap.isFinite, gap >= 0 else {
      throw RuntimeError("A gap must be a finite number of centimetres, 0 or more.")
    }
    guard let group = group as? HybridGroup, let window else {
      throw RuntimeError("Only a group from Gravity.join can open an edge.")
    }
    guard self.group == nil || self.group === group else {
      throw RuntimeError("A fall's edges open onto one group.")
    }
    guard phone != group.id else {
      throw RuntimeError("An edge opens onto another phone, not this one.")
    }
    world.openEdge(edge.core, pointsPerCentimetre: window.screen.pointsPerCentimetre, gap: gap)
    neighbours[edge.core] = phone
    self.group = group
    group.catcher = self
    wake()
  }

  /// Catches a view the phone `phone` threw, through the edge facing it, unless no edge faces it or the views are on
  /// their way home.
  func catchThrow(_ bytes: [UInt8], from phone: String) {
    dispatchPrecondition(condition: .onQueue(.main))
    guard restoration == nil,
      let edge = neighbours.first(where: { $0.value == phone })?.key,
      world.catchThrow(bytes, through: edge)
    else {
      return
    }
    wake()
  }

  func getFrameRate() throws -> Double {
    dispatchPrecondition(condition: .onQueue(.main))
    // The clock stops when the views start back.
    return clock?.frameRate ?? 0
  }

  func setGravityScale(scale: Double) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    // Rust keeps the scale as a 32-bit float, which a Double too big for one would reach as infinity.
    let narrowedScale = Float(scale)
    guard narrowedScale.isFinite, narrowedScale >= 0 else {
      throw RuntimeError("Gravity's scale must be 0 or more, and finite as a 32-bit float.")
    }
    world.setGravityScale(Double(narrowedScale))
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
    let promise = stopFalling()
    flyHome(in: Self.restoreDuration, then: promise)
    return promise
  }

  func rewind() throws -> any Promise<Void> {
    dispatchPrecondition(condition: .onQueue(.main))
    if let restoration {
      return restoration
    }
    let promise = stopFalling()
    guard !history.isEmpty else {
      flyHome(in: Self.restoreDuration, then: promise)
      return promise
    }
    let rewind = Rewind(history)
    let playback = FrameClock { [weak self] seconds in
      self?.play(rewind, by: seconds, then: promise)
    }
    playback.start()
    self.playback = playback
    return promise
  }

  /// The world's own memory, which JavaScript can't see: roughly what Rapier keeps for each body, and the frames
  /// kept for a rewind.
  var memorySize: Int {
    views.count * PhysicsWorld.approximateBytesPerBody + history.memorySize
  }

  /// The index of `view` among the views falling here.
  private func index(of view: any HybridViewSpec) throws -> Int {
    let view: UIView = view.view
    guard let index = views.firstIndex(where: { $0.view === view }) else {
      throw RuntimeError("Only a view falling here can be pinned, joined, weighed or slung.")
    }
    return index
  }

  /// Stops the world and everything that acts on it, and returns the promise of the views' way back.
  private func stopFalling() -> Promise_void {
    let promise = Promise_void.pending()
    restoration = promise
    clock?.stop()
    clock = nil
    grabGesture?.remove()
    grabGesture = nil
    blackHoleGesture?.remove()
    blackHoleGesture = nil
    slingBand?.remove()
    slingBand = nil
    if group?.catcher === self {
      group?.catcher = nil
    }
    group = nil
    neighbours = [:]
    updateSoundUse()
    return promise
  }

  /// Draws the next frame of `rewind`, and once it has played to the start, settles the views into place.
  private func play(_ rewind: Rewind, by seconds: CFTimeInterval, then promise: Promise_void) {
    let poses = rewind.advance(by: seconds)
    for (index, view) in views.enumerated() {
      view.move(to: index < poses.count ? poses[index] : GravityPose())
    }
    guard rewind.isFinished else {
      return
    }
    playback?.stop()
    playback = nil
    flyHome(in: Self.settleDuration, then: promise)
  }

  /// Animates every view back to its place, from wherever it is, then resolves `promise`.
  private func flyHome(in duration: TimeInterval, then promise: Promise_void) {
    UIView.animate(
      withDuration: duration,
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
    sendThrows()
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
    history.record(poses, after: seconds)
    for (view, pose) in zip(views, poses) {
      view.move(to: pose)
    }
    stretchBand()
  }

  /// Sends each view thrown out through an open edge to the phone beyond it, or, while that phone isn't linked, catches
  /// it straight back, so it comes in again where it went out.
  private func sendThrows() {
    while let thrown = world.takeThrow() {
      let isSent = neighbours[thrown.edge].map { group?.send(throw: thrown.bytes, to: $0) == true } ?? false
      if !isSent {
        _ = world.catchThrow(thrown.bytes, through: thrown.edge)
      }
    }
  }

  /// Stretches the sling's band to the view in it, wherever the view has gone, or takes the band away once the sling
  /// has thrown the view or let it fall.
  private func stretchBand() {
    guard let slingBand else {
      return
    }
    guard world.isSlingLoaded else {
      slingBand.remove()
      self.slingBand = nil
      return
    }
    slingBand.stretch()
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
