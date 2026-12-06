internal import GravityCore

extension Edge {
  /// The edge as GravityCore names it.
  var core: UInt32 {
    if self == .left {
      return GRAVITY_EDGE_LEFT
    }
    return GRAVITY_EDGE_RIGHT
  }
}
