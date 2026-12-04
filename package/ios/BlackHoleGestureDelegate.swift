internal import CoreGraphics

/// What a `BlackHoleGesture` pulls: every falling view, towards a finger held where none of them is, in the window's
/// coordinates.
protocol BlackHoleGestureDelegate: AnyObject {
  /// Whether `point` is empty: no falling view is there, and nothing that takes touches of its own, like a button.
  func isEmptySpace(at point: CGPoint) -> Bool
  /// Puts the black hole at `point`, or moves it there.
  func attract(to point: CGPoint)
  /// Takes the black hole away.
  func stopAttracting()
}
