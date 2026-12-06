internal import NitroModules
internal import NitroUIRenderer
internal import UIKit

/// Drops views under physics, reports shakes, and links to another phone to throw views to. NitroUI calls it on the main thread, where UIKit lives.
final class HybridGravity: HybridGravitySpec {
  static func drop(views: [any HybridViewSpec]) throws -> any HybridFallSpec {
    dispatchPrecondition(condition: .onQueue(.main))
    let window = try windowForDropping(views.map { $0.view })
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

  static func pair() throws -> any HybridPairSpec {
    dispatchPrecondition(condition: .onQueue(.main))
    return try HybridPair()
  }
}
