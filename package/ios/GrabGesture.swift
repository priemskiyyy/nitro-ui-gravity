internal import UIKit

/// Lets a finger grab a falling view, drag it around and throw it.
///
/// It watches the whole window, since a falling view can be anywhere in it, but it starts only on a falling view,
/// so the rest of the screen works as it did. It needs the finger to move, so taps still reach the views.
final class GrabGesture: NSObject, UIGestureRecognizerDelegate {
  private let recognizer = UIPanGestureRecognizer()
  private weak var window: UIWindow?
  private weak var delegate: (any GrabGestureDelegate)?
  /// Where the finger touched down. A pan begins only after the finger has moved, by when it may have left a small
  /// view, so this is where to look for the view and where to hold it.
  private var touchDown: CGPoint?

  init(window: UIWindow, delegate: any GrabGestureDelegate) {
    self.window = window
    self.delegate = delegate
    super.init()
    recognizer.maximumNumberOfTouches = 1
    recognizer.delegate = self
    recognizer.addTarget(self, action: #selector(handlePan))
    window.addGestureRecognizer(recognizer)
  }

  /// Stops watching the window.
  func remove() {
    recognizer.view?.removeGestureRecognizer(recognizer)
  }

  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
    touchDown = touch.location(in: window)
    return true
  }

  func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool {
    guard let touchDown, let delegate else {
      return false
    }
    return delegate.indexOfView(at: touchDown) != nil
  }

  @objc private func handlePan(_ recognizer: UIPanGestureRecognizer) {
    guard let delegate else {
      return
    }
    let finger = recognizer.location(in: window)
    if recognizer.state == .began {
      guard let touchDown, let index = delegate.indexOfView(at: touchDown) else {
        return
      }
      delegate.grab(viewAt: index, by: touchDown)
      delegate.drag(to: finger)
      return
    }
    if recognizer.state == .changed {
      delegate.drag(to: finger)
      return
    }
    // Ended, cancelled or failed: whichever way the finger left, the view keeps the speed it had.
    delegate.release()
  }
}
