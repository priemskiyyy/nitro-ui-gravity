internal import UIKit

/// Lets a finger held on empty space become a black hole that pulls every falling view in, follows the finger as it
/// moves, and goes when it lifts.
///
/// It watches the whole window, but starts only where nothing else would take the touch, so buttons and falling
/// views work as they did. It needs the finger to stay still for a moment first, so a quick tap does nothing.
final class BlackHoleGesture: NSObject, UIGestureRecognizerDelegate {
  /// How long a finger has to stay still before the black hole opens, in seconds.
  private static let holdDuration: TimeInterval = 0.25

  private let recognizer = UILongPressGestureRecognizer()
  private let indicator = BlackHoleIndicator()
  private weak var window: UIWindow?
  private weak var delegate: (any BlackHoleGestureDelegate)?

  init(window: UIWindow, delegate: any BlackHoleGestureDelegate) {
    self.window = window
    self.delegate = delegate
    super.init()
    recognizer.minimumPressDuration = Self.holdDuration
    recognizer.delegate = self
    recognizer.addTarget(self, action: #selector(handlePress))
    window.addGestureRecognizer(recognizer)
  }

  /// Stops watching the window, and closes a black hole that's open.
  func remove() {
    recognizer.view?.removeGestureRecognizer(recognizer)
    indicator.disappear()
  }

  func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
    guard let delegate else {
      return false
    }
    return delegate.isEmptySpace(at: gestureRecognizer.location(in: window))
  }

  @objc private func handlePress(_ recognizer: UILongPressGestureRecognizer) {
    guard let delegate, let window else {
      return
    }
    let finger = recognizer.location(in: window)
    if recognizer.state == .began {
      delegate.attract(to: finger)
      indicator.appear(at: finger, in: window)
      return
    }
    if recognizer.state == .changed {
      delegate.attract(to: finger)
      indicator.move(to: finger)
      return
    }
    // Ended, cancelled or failed: whichever way the finger left, the views fall again.
    delegate.stopAttracting()
    indicator.disappear()
  }
}
