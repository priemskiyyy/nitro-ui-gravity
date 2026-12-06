internal import UIKit

extension UIScreen {
  /// How many points make a centimetre on this screen. iOS doesn't say how dense a screen is, but every iPhone drawn
  /// at three pixels a point has 458 to 476 pixels an inch, and every one at two has 326, so this is within a few
  /// percent on any of them.
  var pointsPerCentimetre: Double {
    let pixelsPerInch: Double = scale >= 3 ? 460 : 326
    return pixelsPerInch / scale / 2.54
  }
}
