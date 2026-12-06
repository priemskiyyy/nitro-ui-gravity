package com.margelo.nitro.gravity

import android.graphics.Matrix
import android.view.View
import android.view.ViewGroup
import com.margelo.nitro.renderer.GestureHost

/**
 * Whether a touch at the point, in `view`'s own pixels, reaches something in `view` that takes touches of its own: a
 * button, anything with a NitroUI gesture, or something that scrolls. As Android does, the views under the point are
 * tried from the top down, and one that doesn't take the touch lets it through to those below.
 */
internal fun takesTouches(view: View, x: Float, y: Float): Boolean {
  if (hasTouchHandling(view)) return true
  val group = view as? ViewGroup ?: return false
  val point = FloatArray(2)
  val inverse = Matrix()
  for (index in group.childCount - 1 downTo 0) {
    val child = group.getChildAt(index)
    if (child.visibility != View.VISIBLE) continue
    point[0] = x + group.scrollX - child.left
    point[1] = y + group.scrollY - child.top
    // A child's matrix holds its translation, scale and turn, which the point is undone by.
    if (!child.matrix.isIdentity) {
      child.matrix.invert(inverse)
      inverse.mapPoints(point)
    }
    if (point[0] < 0 || point[1] < 0 || point[0] >= child.width || point[1] >= child.height) continue
    if (takesTouches(child, point[0], point[1])) return true
  }
  return false
}

private fun hasTouchHandling(view: View): Boolean {
  if (view.isClickable || view.isLongClickable) return true
  if (view is GestureHost && view.observeTouch != null) return true
  return view.canScrollVertically(1) || view.canScrollVertically(-1) || view.canScrollHorizontally(1) ||
    view.canScrollHorizontally(-1)
}
