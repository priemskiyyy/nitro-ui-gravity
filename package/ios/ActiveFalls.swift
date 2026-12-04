internal import UIKit

/// The falls under way. Holding them keeps each one alive until it's restored, whatever JavaScript does with its
/// handle, so views are never left lying where they fell. Used only on the main thread.
enum ActiveFalls {
  private static var falls: [ObjectIdentifier: HybridFall] = [:]

  static func insert(_ fall: HybridFall) {
    falls[ObjectIdentifier(fall)] = fall
  }

  static func remove(_ fall: HybridFall) {
    falls.removeValue(forKey: ObjectIdentifier(fall))
  }

  /// Whether `view` is falling now, in any fall.
  static func contains(_ view: UIView) -> Bool {
    falls.values.contains { $0.isDropping(view) }
  }
}
