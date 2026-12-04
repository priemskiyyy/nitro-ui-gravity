internal import GravityCore
internal import QuartzCore

/// A fall's history played backwards, faster than it happened, like a tape rewinding: slow to start, fast in the
/// middle, and slow to stop.
final class Rewind {
  /// How many times faster than it happened the fall plays back.
  private static let speed = 3.0
  /// How long a rewind takes, in seconds: long enough to follow a short fall, and short enough not to wait on a long one.
  private static let durations: ClosedRange<CFTimeInterval> = 0.5...1.5

  private let history: PoseHistory
  private let duration: CFTimeInterval
  private var elapsed: CFTimeInterval = 0

  init(_ history: PoseHistory) {
    self.history = history
    duration = min(max(history.duration / Self.speed, Self.durations.lowerBound), Self.durations.upperBound)
  }

  /// Whether the oldest frame has been played.
  var isFinished: Bool {
    elapsed >= duration
  }

  /// Plays `seconds` more, and returns the poses to draw.
  func advance(by seconds: CFTimeInterval) -> [GravityPose] {
    elapsed = min(elapsed + seconds, duration)
    let progress = elapsed / duration
    // Smoothstep: it eases in and out, and lands exactly on 0 and 1.
    return history.poses(rewoundBy: progress * progress * (3 - 2 * progress))
  }
}
