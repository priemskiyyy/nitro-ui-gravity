internal import GravityCore

extension Edge {
  /// The edge as GravityCore numbers it.
  var core: UInt32 {
    if self == .left {
      return GRAVITY_EDGE_LEFT
    }
    if self == .right {
      return GRAVITY_EDGE_RIGHT
    }
    if self == .top {
      return GRAVITY_EDGE_TOP
    }
    return GRAVITY_EDGE_BOTTOM
  }
}
