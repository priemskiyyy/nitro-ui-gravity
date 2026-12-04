internal import Foundation
internal import QuartzCore

/// Calls back once a display frame with the time until that frame is shown, at a rate that can change.
final class FrameClock: NSObject {
  private let onFrame: (CFTimeInterval) -> Void
  private var link: CADisplayLink?
  private var previousTarget: CFTimeInterval?

  /// How often to call back: as often as the screen refreshes while things move, and rarely while they rest.
  var rate = CAFrameRateRange.moving {
    didSet {
      link?.preferredFrameRateRange = rate
    }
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
    // The simulation runs to the moment the frame appears, so what's drawn matches when it's seen.
    let seconds = link.targetTimestamp - (previousTarget ?? link.timestamp)
    previousTarget = link.targetTimestamp
    onFrame(seconds)
  }
}
