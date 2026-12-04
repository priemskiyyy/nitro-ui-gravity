internal import CoreGraphics
internal import GravityCore

extension GravityFrame {
  init(_ rect: CGRect) {
    self.init(x: Float(rect.minX), y: Float(rect.minY), width: Float(rect.width), height: Float(rect.height))
  }
}
