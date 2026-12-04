package com.margelo.nitro.gravity

import android.view.View
import java.util.Collections
import java.util.IdentityHashMap

/**
 * The root of the window `views` fall in, once they're checked: at least one, each once, all on screen in the same
 * window, each with a size, and none falling already.
 */
internal fun rootForDropping(views: List<View>): View {
  val first = views.firstOrNull()
  require(first != null) { "Drop at least one view." }
  require(first.isAttachedToWindow) { "Only views on screen can fall." }
  val root = first.rootView
  val distinct = Collections.newSetFromMap(IdentityHashMap<View, Boolean>())
  distinct.addAll(views)
  require(distinct.size == views.size) { "A view can fall only once at a time, and one is listed twice." }
  for (view in views) {
    require(view.isAttachedToWindow && view.rootView === root) {
      "Only views on screen, in the same window, can fall together."
    }
    require(view.width > 0 && view.height > 0) { "A view without a size can't fall." }
    require(!ActiveFalls.contains(view)) { "A view can fall only once at a time, and one is falling already." }
  }
  return root
}
