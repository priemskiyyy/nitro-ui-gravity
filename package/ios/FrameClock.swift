internal import Foundation
internal import QuartzCore

/// Calls back once a display frame with the time until that frame is shown, at a rate that can change.
final class FrameClock: NSObject {
  /// How much of each new frame's interval goes into the average: a tenth, so about ten frames make it, and the
  /// rate settles within a second when it changes.
  private static let smoothing = 0.1

  private let onFrame: (CFTimeInterval) -> Void
  private var link: CADisplayLink?
  /// The latest moment a frame was simulated to.
  private var simulatedUntil: CFTimeInterval?
  private var previousTimestamp: CFTimeInterval?
  /// The time between frames, averaged over the last several, or nil before the second frame.
  private var averageInterval: CFTimeInterval?

  /// How often to call back: as often as the screen refreshes while things move, and rarely while they rest.
  var rate = CAFrameRateRange.moving {
    didSet {
      link?.preferredFrameRateRange = rate
    }
  }

  /// How many frames a second come, averaged over the last several, or 0 before there are two.
  var frameRate: Double {
    guard let averageInterval, averageInterval > 0 else {
      return 0
    }
    return 1 / averageInterval
  }

  init(onFrame: @escaping (CFTimeInterval) -> Void) {
    self.onFrame = onFrame
  }

  func start() {
    let link = CADisplayLink(target: self, selector: #selector(tick))
    link.preferredFrameRateRange = rate
    link.add(to: .main, forMode: .common)
    self.link = link
  }

  func stop() {
    link?.invalidate()
    link = nil
  }

  @objc private func tick(_ link: CADisplayLink) {
    measure(link.timestamp)
    // The simulation runs to the moment the frame appears, so what's drawn matches when it's seen. After the rate
    // goes up, a frame can appear before the moment a slower frame was simulated to, and then it simulates nothing.
    let from = simulatedUntil ?? link.timestamp
    simulatedUntil = max(from, link.targetTimestamp)
    onFrame(max(0, link.targetTimestamp - from))
  }

  private func measure(_ timestamp: CFTimeInterval) {
    defer {
      previousTimestamp = timestamp
    }
    guard let previousTimestamp, timestamp > previousTimestamp else {
      return
    }
    let interval = timestamp - previousTimestamp
    averageInterval = averageInterval.map { $0 + (interval - $0) * Self.smoothing } ?? interval
  }
}
