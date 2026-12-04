internal import GravityCore
internal import NitroUIRenderer
internal import QuartzCore
internal import UIKit

/// A view while it falls, and what it had before, to give back when it lands where it started.
final class FallingView {
  let view: UIView
  /// The radius NitroUI was asked to round the view's corners by, which may be more than half its shorter side.
  private let cornerRadius: CGFloat
  /// The view's transform when it was dropped. NitroUI sets one for styles such as a scale, and it's kept.
  private let restingTransform: CATransform3D
  private let restingZPosition: CGFloat
  /// Where layout had the view's centre when it was dropped, which is where its body started.
  private let droppedCenter: CGPoint
  /// The pose drawn last, and where layout had the view then, to notice layout moving it.
  private var pose = GravityPose()
  private var drawnCenter: CGPoint

  init(_ spec: any HybridViewSpec) {
    let view: UIView = spec.view
    self.view = view
    cornerRadius = spec.cornerRadius
    restingTransform = view.transform3D
    restingZPosition = view.layer.zPosition
    droppedCenter = view.center
    drawnCenter = view.center
  }

  /// Where the view is in `window` and how round its corners are, for its body. A radius that isn't a finite number,
  /// 0 or more, gives it square corners.
  func frame(in window: UIWindow) -> GravityFrame {
    let radius = cornerRadius.isFinite ? max(0, cornerRadius) : 0
    return GravityFrame(view.convert(view.bounds, to: window), cornerRadius: radius)
  }

  /// Draws the view above its siblings that don't fall, so it passes in front of them.
  func lift() {
    view.layer.zPosition = restingZPosition + 1
  }

  /// Draws the view where `pose` puts it.
  func move(to pose: GravityPose) {
    self.pose = pose
    draw()
  }

  /// Draws the view again if layout has moved it, so it stays where its body is.
  func followLayout() {
    if view.center != drawnCenter {
      draw()
    }
  }

  /// The view's own size, which is its body's.
  var size: CGSize {
    view.bounds.size
  }

  /// Whether `point`, in the window's coordinates, is on the view where it's drawn now.
  func contains(_ point: CGPoint) -> Bool {
    view.point(inside: view.convert(point, from: nil), with: nil)
  }

  /// Puts back the transform the view had. Called inside an animation, it flies back.
  func returnToRest() {
    view.transform3D = restingTransform
  }

  /// Puts the view back among its siblings once it's home.
  func land() {
    view.layer.zPosition = restingZPosition
  }

  private func draw() {
    drawnCenter = view.center
    // The transform moves the view from wherever layout has it now, which may not be where it was dropped.
    let offset = CGVector(
      dx: droppedCenter.x + CGFloat(pose.x) - drawnCenter.x,
      dy: droppedCenter.y + CGFloat(pose.y) - drawnCenter.y
    )
    view.transform3D = CATransform3DConcat(restingTransform, CATransform3D(turningBy: CGFloat(pose.angle), thenShiftingBy: offset))
  }
}
