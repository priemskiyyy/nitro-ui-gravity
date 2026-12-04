internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// Drops views under physics, and reports shakes. NitroUI calls it on the main thread, where UIKit lives.
final class HybridGravity: HybridGravitySpec {
  static func drop(views: [any HybridViewSpec]) throws -> any HybridFallSpec {
    dispatchPrecondition(condition: .onQueue(.main))
    let views: [UIView] = views.map { $0.view }
    let window = try windowForDropping(views)
    return try HybridFall(views: views, in: window)
  }

  static func addOnShakeListener(listener: any Callback<(), Void>) throws -> ShakeSubscription {
    dispatchPrecondition(condition: .onQueue(.main))
    let id = DeviceMotion.shared.addShakeListener { listener() }
    return ShakeSubscription(remove: .native {
      dispatchPrecondition(condition: .onQueue(.main))
      DeviceMotion.shared.removeShakeListener(id)
    })
  }
}
