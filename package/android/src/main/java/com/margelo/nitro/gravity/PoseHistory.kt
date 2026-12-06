package com.margelo.nitro.gravity

/**
 * The poses a fall's views were drawn in, frame by frame, while anything moved, to play backwards when the fall is
 * rewound. It keeps the last 20 seconds of motion: at 60 frames a second, for 40 views, about 600 kilobytes.
 */
internal class PoseHistory {
  /** When each frame was drawn, in seconds of motion: time that nothing moved in isn't counted, so a rewind skips it. */
  private val times = ArrayList<Double>()
  private val frames = ArrayList<FloatArray>()
  private var floatCount = 0L

  /** The seconds of motion from the oldest frame kept to the newest. */
  val duration: Double
    get() {
      if (times.isEmpty()) return 0.0
      return times.last() - times.first()
    }

  val isEmpty: Boolean
    get() = frames.isEmpty()

  /** Roughly the memory the frames take. */
  val memorySize: Long
    get() = floatCount * Float.SIZE_BYTES

  /** Keeps a copy of `poses` as the frame drawn `seconds` after the last one. */
  fun record(poses: FloatArray, seconds: Double) {
    times.add((times.lastOrNull() ?: 0.0) + seconds)
    frames.add(poses.copyOf())
    floatCount += poses.size
    dropOldFrames()
  }

  /**
   * The frame `progress` of the way back from the newest, at 0, to the oldest, at 1. Each view that joined the fall
   * after that frame was drawn gets no pose, which puts it where it joined.
   */
  fun poses(rewoundBy: Double): FloatArray {
    if (times.isEmpty()) return FloatArray(0)
    val time = times.last() - duration * rewoundBy
    // The last frame drawn at or before that time: the frames are in order, so a binary search finds it.
    var low = 0
    var high = times.size - 1
    while (low < high) {
      val middle = (low + high + 1) / 2
      if (times[middle] <= time) {
        low = middle
        continue
      }
      high = middle - 1
    }
    return frames[low]
  }

  private fun dropOldFrames() {
    val last = times.lastOrNull() ?: return
    if (last - times.first() <= SPAN + SLACK) return
    val count = times.indexOfFirst { last - it <= SPAN }
    for (index in 0 until count) floatCount -= frames[index].size
    times.subList(0, count).clear()
    frames.subList(0, count).clear()
  }

  private companion object {
    const val SPAN = 20.0
    /**
     * How much older than the span the oldest frame gets before frames are dropped, so they're dropped in batches of
     * a second's worth instead of one a frame.
     */
    const val SLACK = 1.0
  }
}
