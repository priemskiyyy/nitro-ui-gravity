package com.margelo.nitro.gravity

import android.view.MotionEvent

/** A gesture that watches every touch in a window, through `WindowTouches`, before the window's views get it. */
internal interface WindowGesture {
  /** Sees a touch event, in the window's pixels. Once the gesture claims the touch, it alone sees the rest of it. */
  fun onTouch(event: MotionEvent)

  /** Another gesture claimed the touch under way, so this one stops following it. */
  fun onTouchTaken()
}
