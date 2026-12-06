package com.margelo.nitro.gravity

import android.os.SystemClock
import android.view.MotionEvent
import android.view.Window
import java.util.WeakHashMap

/**
 * Shows every touch in a window to the falls' gestures before the window's views get it, as iOS lets gesture
 * recognizers on the window watch every touch. A gesture that claims a touch takes the rest of it, and the views see
 * it cancelled, as a recognizer that begins cancels the touches in its view.
 *
 * It sits in the window's callback, between the window and the activity, while any gesture watches the window. Used
 * only on the main thread.
 */
internal class WindowTouches private constructor(private val window: Window, private val next: Window.Callback) :
  Window.Callback by next {
  private val gestures = ArrayList<WindowGesture>()
  /** The gesture that claimed the touch under way, until it ends. */
  private var claimant: WindowGesture? = null

  fun add(gesture: WindowGesture) {
    gestures.add(gesture)
  }

  /** Stops showing touches to `gesture`, and once no gesture is left, leaves the window's callback as it was. */
  fun remove(gesture: WindowGesture) {
    gestures.remove(gesture)
    if (claimant === gesture) claimant = null
    if (gestures.isNotEmpty()) return
    installed.remove(window)
    // Something that wrapped the callback after this would lose its place, so then this stays, passing touches on.
    if (window.callback === this) window.callback = next
  }

  /** Gives the rest of the touch under way to `gesture`, and cancels it for the views and the other gestures. */
  fun claim(gesture: WindowGesture) {
    claimant = gesture
    val now = SystemClock.uptimeMillis()
    val cancel = MotionEvent.obtain(now, now, MotionEvent.ACTION_CANCEL, 0f, 0f, 0)
    next.dispatchTouchEvent(cancel)
    cancel.recycle()
    for (other in gestures.toList()) {
      if (other !== gesture) other.onTouchTaken()
    }
  }

  override fun dispatchTouchEvent(event: MotionEvent): Boolean {
    val owner = claimant
    if (owner != null) {
      owner.onTouch(event)
      if (isEnd(event)) claimant = null
      return true
    }
    // A gesture may claim the touch while it looks at this event, and then the views don't get it.
    for (gesture in gestures.toList()) {
      gesture.onTouch(event)
      if (claimant != null) {
        if (isEnd(event)) claimant = null
        return true
      }
    }
    return next.dispatchTouchEvent(event)
  }

  companion object {
    private val installed = WeakHashMap<Window, WindowTouches>()

    /** The touches of `window`, watched from now on. */
    fun of(window: Window): WindowTouches {
      val existing = installed[window]
      if (existing != null) return existing
      val touches = WindowTouches(window, window.callback)
      window.callback = touches
      installed[window] = touches
      return touches
    }

    private fun isEnd(event: MotionEvent): Boolean =
      event.actionMasked == MotionEvent.ACTION_UP || event.actionMasked == MotionEvent.ACTION_CANCEL
  }
}
