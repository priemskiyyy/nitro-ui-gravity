package com.margelo.nitro.gravity

import android.view.Choreographer

/** Calls back once a display frame with the seconds since the last call, at a rate that can change. */
internal class FrameClock(private val onFrame: (seconds: Double) -> Unit) : Choreographer.FrameCallback {
  private val choreographer = Choreographer.getInstance()
  private var isRunning = false
  /** When the last frame called back began, in nanoseconds, or null before the first. */
  private var previousFrameTime: Long? = null
  /** The time between calls, averaged over the last several, or null before the second. */
  private var averageInterval: Double? = null

  /** How often to call back. Going up takes effect from the next frame. */
  var rate = ClockRate.MOVING
    set(value) {
      if (field == value) return
      field = value
      // A resting clock waits a while for its next frame, and moving views shouldn't wait on it.
      if (isRunning && value == ClockRate.MOVING) {
        choreographer.removeFrameCallback(this)
        choreographer.postFrameCallback(this)
      }
    }

  /** How many frames a second come, averaged over the last several, or 0 before there are two. */
  val frameRate: Double
    get() {
      val interval = averageInterval ?: return 0.0
      if (interval <= 0) return 0.0
      return 1 / interval
    }

  fun start() {
    if (isRunning) return
    isRunning = true
    choreographer.postFrameCallback(this)
  }

  fun stop() {
    isRunning = false
    choreographer.removeFrameCallback(this)
  }

  override fun doFrame(frameTimeNanos: Long) {
    if (!isRunning) return
    val previous = previousFrameTime
    previousFrameTime = frameTimeNanos
    // The first frame has nothing to measure from, so it draws the views where they are.
    val seconds = if (previous == null) 0.0 else (frameTimeNanos - previous).coerceAtLeast(0) / NANOSECONDS
    if (previous != null) measure(seconds)
    onFrame(seconds)
    // The callback may have stopped the clock.
    if (!isRunning) return
    // Or woken it, which asked for the next frame already. Choreographer would call back once for each request, so
    // the frame asks only once.
    choreographer.removeFrameCallback(this)
    if (rate == ClockRate.RESTING) {
      choreographer.postFrameCallbackDelayed(this, RESTING_DELAY_MILLISECONDS)
      return
    }
    choreographer.postFrameCallback(this)
  }

  private fun measure(interval: Double) {
    if (interval <= 0) return
    val average = averageInterval
    averageInterval = if (average == null) interval else average + (interval - average) * SMOOTHING
  }

  private companion object {
    const val NANOSECONDS = 1_000_000_000.0
    /**
     * How long a resting clock waits before asking for its next frame, in milliseconds. The frame comes with the next
     * refresh after it, so about 15 frames a second.
     */
    const val RESTING_DELAY_MILLISECONDS = 55L
    /**
     * How much of each new frame's interval goes into the average: a tenth, so about ten frames make it, and the rate
     * settles within a second when it changes.
     */
    const val SMOOTHING = 0.1
  }
}
