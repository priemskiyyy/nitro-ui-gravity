internal import QuartzCore
internal import UIKit

/// Taps the phone when views land hard, harder for harder landings, but never so often that the taps blur into a
/// buzz. Phones without a Taptic Engine, and simulators, stay still.
final class ImpactHaptics {
  /// The impact, in points per second, that taps at full strength. A view dropped from the top of the screen lands
  /// at about 1,600.
  private static let fullStrength: Float = 1_500
  /// The softest tap worth making. Below it, the motor barely moves.
  private static let softest: Float = 0.2
  /// The least time between taps, in seconds: twenty taps a second, about as fast as a finger tells them apart.
  private static let interval: CFTimeInterval = 0.05

  private let generator = UIImpactFeedbackGenerator(style: .rigid)
  private var lastTap: CFTimeInterval = -.infinity

  init() {
    generator.prepare()
  }

  /// Taps for an impact of `impact` points per second, unless it's 0 or comes too soon after the last tap.
  func feel(_ impact: Float) {
    let now = CACurrentMediaTime()
    guard impact > 0, now - lastTap >= Self.interval else {
      return
    }
    lastTap = now
    let intensity = min(1, max(Self.softest, impact / Self.fullStrength))
    generator.impactOccurred(intensity: CGFloat(intensity))
    generator.prepare()
  }
}
