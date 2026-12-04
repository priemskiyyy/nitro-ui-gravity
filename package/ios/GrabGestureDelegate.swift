internal import CoreGraphics

/// What a `GrabGesture` moves: views, picked by where a finger is, in the window's coordinates.
protocol GrabGestureDelegate: AnyObject {
  /// The index of the view drawn on top at `point`, or nil if there's none.
  func indexOfView(at point: CGPoint) -> Int?
  /// Holds the view at `index` by `point`.
  func grab(viewAt index: Int, by point: CGPoint)
  /// Moves the finger holding a view to `point`.
  func drag(to point: CGPoint)
  /// Lets go of the view held.
  func release()
}
