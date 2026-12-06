package com.margelo.nitro.gravity

import android.os.Handler
import android.os.Looper
import android.view.MotionEvent
import android.view.View
import kotlin.math.hypot

/**
 * Lets a finger held on empty space become a black hole that pulls every falling view in, follows the finger as it
 * moves, and goes when it lifts.
 *
 * It watches the whole window, but starts only where nothing else would take the touch, so buttons and falling views
 * work as they did. It needs the finger to stay still for a moment first, so a quick tap does nothing.
 */
internal class BlackHoleGesture(
  private val touches: WindowTouches,
  root: View,
  private val density: Float,
  /** How far a finger may wander, in pixels, while it's held. */
  private val touchSlop: Float,
  private val delegate: BlackHoleGestureDelegate,
) : WindowGesture {
  private val handler = Handler(Looper.getMainLooper())
  private val indicator = BlackHoleIndicator(root)
  private val opening = Runnable { open() }
  private var pointerId = NO_POINTER
  private var downX = 0f
  private var downY = 0f
  /** Where the finger is now, in pixels. */
  private var fingerX = 0f
  private var fingerY = 0f
  private var isOpen = false

  init {
    touches.add(this)
  }

  /** Stops watching the window, and closes a black hole that's open. */
  fun remove() {
    touches.remove(this)
    handler.removeCallbacks(opening)
    indicator.disappear()
  }

  override fun onTouch(event: MotionEvent) {
    if (event.actionMasked == MotionEvent.ACTION_DOWN) {
      reset()
      if (!delegate.isEmptySpace(event.x / density, event.y / density)) return
      pointerId = event.getPointerId(0)
      downX = event.x
      downY = event.y
      fingerX = event.x
      fingerY = event.y
      handler.postDelayed(opening, HOLD_MILLISECONDS)
      return
    }
    val pointer = event.findPointerIndex(pointerId)
    if (pointer < 0) return
    fingerX = event.getX(pointer)
    fingerY = event.getY(pointer)
    if (isEnding(event)) {
      // Whichever way the finger left, the views fall again.
      if (isOpen) {
        delegate.stopAttracting()
        indicator.disappear()
      }
      reset()
      return
    }
    if (event.actionMasked != MotionEvent.ACTION_MOVE) return
    if (isOpen) {
      delegate.attract(fingerX / density, fingerY / density)
      indicator.move(fingerX, fingerY)
      return
    }
    // A finger that wanders before the black hole opens is doing something else.
    if (hypot(fingerX - downX, fingerY - downY) >= touchSlop) reset()
  }

  override fun onTouchTaken() {
    reset()
  }

  private fun open() {
    isOpen = true
    touches.claim(this)
    delegate.attract(fingerX / density, fingerY / density)
    indicator.appear(fingerX, fingerY)
  }

  private fun isEnding(event: MotionEvent): Boolean {
    val action = event.actionMasked
    if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) return true
    return action == MotionEvent.ACTION_POINTER_UP && event.getPointerId(event.actionIndex) == pointerId
  }

  private fun reset() {
    handler.removeCallbacks(opening)
    pointerId = NO_POINTER
    isOpen = false
  }

  private companion object {
    const val NO_POINTER = -1
    /** How long a finger has to stay still before the black hole opens, in milliseconds. */
    const val HOLD_MILLISECONDS = 250L
  }
}
