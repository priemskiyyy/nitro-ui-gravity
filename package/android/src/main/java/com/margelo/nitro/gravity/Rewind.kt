package com.margelo.nitro.gravity

/**
 * A fall's history played backwards, faster than it happened, like a tape rewinding: slow to start, fast in the
 * middle, and slow to stop.
 */
internal class Rewind(private val history: PoseHistory) {
  private val duration = (history.duration / SPEED).coerceIn(SHORTEST, LONGEST)
  private var elapsed = 0.0

  /** Whether the oldest frame has been played. */
  val isFinished: Boolean
    get() = elapsed >= duration

  /** Plays `seconds` more, and returns the poses to draw. */
  fun advance(seconds: Double): FloatArray {
    elapsed = (elapsed + seconds).coerceAtMost(duration)
    val progress = elapsed / duration
    // Smoothstep: it eases in and out, and lands exactly on 0 and 1.
    return history.poses(rewoundBy = progress * progress * (3 - 2 * progress))
  }

  private companion object {
    /** How many times faster than it happened the fall plays back. */
    const val SPEED = 3.0
    /**
     * How long a rewind takes, in seconds: long enough to follow a short fall, and short enough not to wait on a
     * long one.
     */
    const val SHORTEST = 0.5
    const val LONGEST = 1.5
  }
}
