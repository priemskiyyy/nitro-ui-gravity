internal import QuartzCore
internal import UIKit

/// What a black hole looks like under the finger: a dark core inside a spinning ring of colour, in a soft glow,
/// drawn above everything in the window.
final class BlackHoleIndicator {
  private static let size: CGFloat = 160
  private static let ringRadius: CGFloat = 36
  private static let ringWidth: CGFloat = 7
  private static let coreRadius: CGFloat = 22
  /// How long the ring takes to turn once, in seconds.
  private static let spinDuration: CFTimeInterval = 0.9
  private static let appearDuration: CFTimeInterval = 0.25
  private static let disappearDuration: CFTimeInterval = 0.2
  /// The scale the black hole opens from and closes to.
  private static let closedScale: CGFloat = 0.25

  private let container = CALayer()
  private let ring = CAGradientLayer()

  init() {
    let bounds = CGRect(x: 0, y: 0, width: Self.size, height: Self.size)
    let centre = CGPoint(x: bounds.midX, y: bounds.midY)
    container.bounds = bounds
    container.opacity = 0
    // Above falling views, which are lifted above their siblings, wherever they are in the window.
    container.zPosition = 1_000

    let glow = CAGradientLayer()
    glow.type = .radial
    glow.frame = bounds
    glow.colors = [Self.color(0x7C4DFF, alpha: 0.6), Self.color(0xFF3D7F, alpha: 0.25), Self.color(0xFF3D7F, alpha: 0)]
    glow.locations = [0, 0.45, 1]
    glow.startPoint = CGPoint(x: 0.5, y: 0.5)
    glow.endPoint = CGPoint(x: 1, y: 1)

    ring.type = .conic
    ring.frame = bounds
    ring.colors = [0xFF3D7F, 0xFFB300, 0x4BE3A6, 0x5CB8FF, 0x7C4DFF, 0xFF3D7F].map { Self.color($0, alpha: 1) }
    ring.startPoint = CGPoint(x: 0.5, y: 0.5)
    ring.endPoint = CGPoint(x: 0.5, y: 0)
    let ringShape = CAShapeLayer()
    ringShape.frame = bounds
    ringShape.path = Self.circle(around: centre, radius: Self.ringRadius)
    ringShape.fillColor = nil
    ringShape.strokeColor = UIColor.black.cgColor
    ringShape.lineWidth = Self.ringWidth
    ring.mask = ringShape

    let core = CAShapeLayer()
    core.frame = bounds
    core.path = Self.circle(around: centre, radius: Self.coreRadius)
    core.fillColor = Self.color(0x1C1633, alpha: 1)

    container.addSublayer(glow)
    container.addSublayer(ring)
    container.addSublayer(core)
  }

  /// Opens the black hole at `point` in `window`, growing out of the finger.
  func appear(at point: CGPoint, in window: UIWindow) {
    if container.superlayer !== window.layer {
      window.layer.addSublayer(container)
    }
    move(to: point)
    if !UIAccessibility.isReduceMotionEnabled {
      let spin = CABasicAnimation(keyPath: "transform.rotation.z")
      spin.fromValue = 0
      spin.toValue = 2 * Double.pi
      spin.duration = Self.spinDuration
      spin.repeatCount = .infinity
      ring.add(spin, forKey: "spin")
    }
    animate(opacity: 1, scale: 1, duration: Self.appearDuration, timing: .easeOut)
  }

  /// Moves the black hole to `point` at once, to stay under the finger.
  func move(to point: CGPoint) {
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    container.position = point
    CATransaction.commit()
  }

  /// Closes the black hole into its centre, and takes it out of the window once it's gone.
  func disappear() {
    guard container.superlayer != nil else {
      return
    }
    animate(opacity: 0, scale: Self.closedScale, duration: Self.disappearDuration, timing: .easeIn) { [weak self] in
      // A new black hole may have opened while this one closed.
      guard let self, container.opacity == 0 else {
        return
      }
      container.removeFromSuperlayer()
      ring.removeAnimation(forKey: "spin")
    }
  }

  private func animate(
    opacity: Float,
    scale: CGFloat,
    duration: CFTimeInterval,
    timing: CAMediaTimingFunctionName,
    completion: (() -> Void)? = nil
  ) {
    let presentation = container.presentation() ?? container
    let fromOpacity = presentation.opacity
    let fromScale = presentation.value(forKeyPath: "transform.scale") as? CGFloat ?? Self.closedScale
    CATransaction.begin()
    CATransaction.setCompletionBlock(completion)
    CATransaction.setDisableActions(true)
    container.opacity = opacity
    container.transform = CATransform3DMakeScale(scale, scale, 1)
    let fade = CABasicAnimation(keyPath: "opacity")
    fade.fromValue = fromOpacity
    let grow = CABasicAnimation(keyPath: "transform.scale")
    grow.fromValue = fromScale
    let group = CAAnimationGroup()
    group.animations = [fade, grow]
    group.duration = duration
    group.timingFunction = CAMediaTimingFunction(name: timing)
    container.add(group, forKey: "visibility")
    CATransaction.commit()
  }

  private static func circle(around centre: CGPoint, radius: CGFloat) -> CGPath {
    CGPath(
      ellipseIn: CGRect(x: centre.x - radius, y: centre.y - radius, width: radius * 2, height: radius * 2),
      transform: nil
    )
  }

  private static func color(_ hex: UInt32, alpha: CGFloat) -> CGColor {
    UIColor(
      red: CGFloat((hex >> 16) & 0xFF) / 255,
      green: CGFloat((hex >> 8) & 0xFF) / 255,
      blue: CGFloat(hex & 0xFF) / 255,
      alpha: alpha
    ).cgColor
  }
}
