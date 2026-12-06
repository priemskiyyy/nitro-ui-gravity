package com.margelo.nitro.gravity

import android.view.View

/**
 * The falls under way. Holding them keeps each one alive until it's restored, whatever JavaScript does with its
 * handle, so views are never left lying where they fell. Used only on the main thread.
 */
internal object ActiveFalls {
  private val falls = LinkedHashSet<HybridFall>()

  fun insert(fall: HybridFall) {
    falls.add(fall)
  }

  fun remove(fall: HybridFall) {
    falls.remove(fall)
  }

  /** Whether `view` is falling now, in any fall. */
  fun contains(view: View): Boolean = falls.any { it.isDropping(view) }
}
