internal import QuartzCore
internal import UIKit

/// The band of a sling: two strands from either side of where a view sat, where a slingshot's forks would be, to the
/// view's centre, so pulling the view back stretches them. It's drawn just behind the view, as a pouch holds a stone
/// from behind, and above the views around it that aren't falling, such as a slingshot's stand.
final class SlingBand {
  /// How far past the view's edges the forks are, in points.
  private static let forkGap: CGFloat = 8
  private static let width: CGFloat = 6

  private let layer = CAShapeLayer()
  private weak var view: UIView?
  private let leftFork: CGPoint
  private let rightFork: CGPoint

  /// Shows a band behind `view`, which is in `container`, from forks either side of where the view is now.
  init(behind view: UIView, in container: UIView) {
    self.view = view
    let rest = Self.centre(of: view, in: container)
    let reach = view.bounds.width / 2 + Self.forkGap
    leftFork = CGPoint(x: rest.x - reach, y: rest.y)
    rightFork = CGPoint(x: rest.x + reach, y: rest.y)
    layer.frame = container.bounds
    layer.fillColor = nil
    layer.strokeColor = UIColor(red: 0.42, green: 0.16, blue: 0.29, alpha: 1).cgColor
    layer.lineWidth = Self.width
    layer.lineCap = .round
    layer.lineJoin = .round
    // A falling view is lifted a step above its siblings. Half a step puts the band between them.
    layer.zPosition = view.layer.zPosition - 0.5
    container.layer.addSublayer(layer)
    stretch()
  }

  /// Draws the strands from the forks to the view's centre, wherever the view has gone.
  func stretch() {
    guard let view, let container = view.superview else {
      return
    }
    let centre = Self.centre(of: view, in: container)
    let path = CGMutablePath()
    path.move(to: leftFork)
    path.addLine(to: centre)
    path.addLine(to: rightFork)
    // Without this, the path would animate from the last frame's, a frame behind the view.
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    layer.path = path
    CATransaction.commit()
  }

  func remove() {
    layer.removeFromSuperlayer()
  }

  private static func centre(of view: UIView, in container: UIView) -> CGPoint {
    view.convert(CGPoint(x: view.bounds.midX, y: view.bounds.midY), to: container)
  }
}
