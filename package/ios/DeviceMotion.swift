internal import CoreGraphics
internal import CoreMotion
internal import Foundation

/// The phone's motion sensors, shared by every fall and shake listener, as Apple asks for one motion manager per
/// app. They run only while something uses them. Readings arrive on the main queue: each is a few numbers, and
/// everything that reads them lives there.
final class DeviceMotion {
  static let shared = DeviceMotion()

  /// How hard a jolt must be to count as a shake, in units of gravity, on top of gravity itself. Walking or putting
  /// the phone down stays below it.
  private static let shakeThreshold = 2.0
  /// How long after a shake the next one counts, in seconds. One shake jolts the phone back and forth several times.
  private static let shakeCooldown: TimeInterval = 1
  private static let interval: TimeInterval = 1.0 / 60.0

  private let manager = CMMotionManager()
  private var users = 0
  private var shakeListeners: [UUID: () -> Void] = [:]
  private var lastShake: TimeInterval = -.infinity

  /// Gravity on the screen's axes, in units of full gravity: `(0, 1)` while the phone stands upright, and about
  /// `(0, 0)` while it lies flat. Without sensors, as on a simulator, it stays straight down.
  private(set) var gravity = CGVector(dx: 0, dy: 1)

  /// The pull of the phone's own motion on the screen's axes, in units of full gravity. What an accelerometer reads,
  /// gravity and this together, is what loose things in the phone feel: gravity while it's still, and nothing while
  /// it falls freely.
  private(set) var jolt = CGVector.zero

  private init() {}

  /// Starts the sensors for a new user, unless they're running already. Each call needs a `removeUser()`.
  func addUser() {
    users += 1
    guard users == 1, manager.isDeviceMotionAvailable else {
      return
    }
    manager.deviceMotionUpdateInterval = Self.interval
    manager.startDeviceMotionUpdates(to: .main) { [weak self] motion, _ in
      guard let self, let motion else {
        return
      }
      receive(motion)
    }
  }

  /// Stops the sensors once their last user is done.
  func removeUser() {
    precondition(users > 0, "more users removed than added")
    users -= 1
    if users == 0 {
      manager.stopDeviceMotionUpdates()
    }
  }

  /// Calls `listener` on each shake until it's removed.
  func addShakeListener(_ listener: @escaping () -> Void) -> UUID {
    let id = UUID()
    shakeListeners[id] = listener
    addUser()
    return id
  }

  /// Stops calling a listener. Removing it twice does nothing more.
  func removeShakeListener(_ id: UUID) {
    guard shakeListeners.removeValue(forKey: id) != nil else {
      return
    }
    removeUser()
  }

  private func receive(_ motion: CMDeviceMotion) {
    // Core Motion's y points to the top of the phone, and the screen's y points down.
    gravity = CGVector(dx: motion.gravity.x, dy: -motion.gravity.y)
    jolt = CGVector(dx: motion.userAcceleration.x, dy: -motion.userAcceleration.y)
    let jolt = motion.userAcceleration
    let strength = (jolt.x * jolt.x + jolt.y * jolt.y + jolt.z * jolt.z).squareRoot()
    guard strength > Self.shakeThreshold, motion.timestamp - lastShake > Self.shakeCooldown else {
      return
    }
    lastShake = motion.timestamp
    for listener in shakeListeners.values {
      listener()
    }
  }
}
