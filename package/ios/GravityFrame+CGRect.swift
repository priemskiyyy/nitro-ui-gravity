internal import CoreGraphics
internal import GravityCore

extension GravityFrame {
  init(_ rect: CGRect, cornerRadius: CGFloat) {
    self.init(
      x: Float(rect.minX),
      y: Float(rect.minY),
      width: Float(rect.width),
      height: Float(rect.height),
      corner_radius: Float(cornerRadius)
    )
  }
}
