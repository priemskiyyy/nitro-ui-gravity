internal import NitroModules
internal import UIKit

/// The window `views` fall in, once they're checked: at least one, each once, all on screen in the same window,
/// each with a size, and none falling already.
func windowForDropping(_ views: [UIView]) throws -> UIWindow {
  guard let first = views.first else {
    throw RuntimeError("Drop at least one view.")
  }
  guard let window = first.window else {
    throw RuntimeError("Only views on screen can fall.")
  }
  let distinct = Set(views.map(ObjectIdentifier.init))
  guard distinct.count == views.count else {
    throw RuntimeError("A view can fall only once at a time, and one is listed twice.")
  }
  for view in views {
    guard view.window === window else {
      throw RuntimeError("Only views on screen, in the same window, can fall together.")
    }
    guard !view.bounds.isEmpty else {
      throw RuntimeError("A view without a size can't fall.")
    }
    guard !ActiveFalls.contains(view) else {
      throw RuntimeError("A view can fall only once at a time, and one is falling already.")
    }
  }
  return window
}
