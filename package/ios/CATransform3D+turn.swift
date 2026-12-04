internal import QuartzCore

extension CATransform3D {
  /// A turn by `angle` radians, clockwise about the view's centre, then a shift by `offset` on the screen's axes.
  init(turningBy angle: CGFloat, thenShiftingBy offset: CGVector) {
    self = CATransform3DConcat(
      CATransform3DMakeRotation(angle, 0, 0, 1),
      CATransform3DMakeTranslation(offset.dx, offset.dy, 0)
    )
  }
}
