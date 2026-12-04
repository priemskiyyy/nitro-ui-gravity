package com.margelo.nitro.gravity

/** What a grab gesture asks of the fall it grabs views in. Points are in the window's dp. */
internal interface GrabGestureDelegate {
  /** The index of the falling view drawn topmost at the point, or null if there's none. */
  fun indexOfView(x: Float, y: Float): Int?

  /** Holds the view at `index` by the point. */
  fun grab(index: Int, x: Float, y: Float)

  /** Moves the finger holding the view. */
  fun drag(x: Float, y: Float)

  /** Lets go of the view, which keeps its speed. */
  fun release()
}
