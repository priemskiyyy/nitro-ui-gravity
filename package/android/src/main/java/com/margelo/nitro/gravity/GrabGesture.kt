package com.margelo.nitro.gravity

import android.view.MotionEvent
import kotlin.math.hypot

/**
 * Lets a finger grab a falling view, drag it around and throw it.
 *
 * It watches the whole window, since a falling view can be anywhere in it, but it starts only on a falling view, so
 * the rest of the screen works as it did. It needs the finger to move, so taps still reach the views.
 */
internal class GrabGesture(
  private val touches: WindowTouches,
  private val density: Float,
  /** How far a finger moves, in pixels, before it's dragging rather than tapping. */
  private val touchSlop: Float,
  private val delegate: GrabGestureDelegate,
) : WindowGesture {
  private var pointerId = NO_POINTER
  /**
   * Where the finger touched down, in pixels. The grab begins only after the finger has moved, by when it may have
   * left a small view, so this is where to look for the view and where to hold it.
   */
  private var downX = 0f
  private var downY = 0f
  /** The view under the finger when it touched down, or null if it touched down elsewhere. */
  private var index: Int? = null
  private var isGrabbing = false

  init {
    touches.add(this)
  }

  /** Stops watching the window. */
  fun remove() {
    touches.remove(this)
  }

  override fun onTouch(event: MotionEvent) {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      pointerId = event.getPointerId(0)
      downX = event.x
      downY = event.y
      index = delegate.indexOfView(downX / density, downY / density)
      isGrabbing = false
      return
    }
    val pointer = event.findPointerIndex(pointerId)
    if (pointer < 0) return
    val x = event.getX(pointer)
    val y = event.getY(pointer)
    if (isEnding(event)) {
      // Whichever way the finger left, the view keeps the speed it had.
      if (isGrabbing) delegate.release()
      reset()
      return
    }
    if (event.actionMasked != MotionEvent.ACTION_MOVE) return
    if (isGrabbing) {
      delegate.drag(x / density, y / density)
      return
    }
    val grabbed = index ?: return
    if (hypot(x - downX, y - downY) < touchSlop) return
    isGrabbing = true
    touches.claim(this)
    delegate.grab(grabbed, downX / density, downY / density)
    delegate.drag(x / density, y / density)
  }

  override fun onTouchTaken() {
    reset()
  }

  private fun isEnding(event: MotionEvent): Boolean {
    val action = event.actionMasked
    if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) return true
    return action == MotionEvent.ACTION_POINTER_UP && event.getPointerId(event.actionIndex) == pointerId
  }

  private fun reset() {
    pointerId = NO_POINTER
    index = null
    isGrabbing = false
  }

  private companion object {
    const val NO_POINTER = -1
  }
}
