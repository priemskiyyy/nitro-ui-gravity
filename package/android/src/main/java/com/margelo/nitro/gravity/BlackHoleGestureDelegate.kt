package com.margelo.nitro.gravity

/** What a black hole gesture asks of the fall it pulls views in. Points are in the window's dp. */
internal interface BlackHoleGestureDelegate {
  /** Whether nothing at the point would take a touch: no falling view, and nothing that takes touches of its own. */
  fun isEmptySpace(x: Float, y: Float): Boolean

  /** Puts a black hole at the point, or moves it there. */
  fun attract(x: Float, y: Float)

  /** Takes the black hole away. */
  fun stopAttracting()
}
