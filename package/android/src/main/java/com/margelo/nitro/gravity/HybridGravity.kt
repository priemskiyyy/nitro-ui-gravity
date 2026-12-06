package com.margelo.nitro.gravity

import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView

/** Drops views under physics, reports shakes, and links to another phone to throw views to. NitroUI calls it on the main thread, where views live. */
class HybridGravity : HybridGravitySpec() {
  companion object : HybridGravitySpec.Companion {
    override fun drop(views: Array<HybridViewSpec>): HybridFallSpec {
      checkMainThread()
      val root = rootForDropping(views.map { (it as NativeView).nativeState.view })
      return HybridFall(views, root)
    }

    override fun addOnShakeListener(listener: Callback<() -> Unit>): ShakeSubscription {
      checkMainThread()
      val id = DeviceMotion.addShakeListener { listener.callAndForget() }
      return ShakeSubscription(
        Callback.Arity0 {
          checkMainThread()
          DeviceMotion.removeShakeListener(id)
        },
      )
    }

    override fun join(group: String): HybridGroupSpec {
      checkMainThread()
      require(HybridGroup.isName(group)) { "A group's name is 1 to 20 letters, digits and dashes." }
      return HybridGroup(group)
    }
  }
}
