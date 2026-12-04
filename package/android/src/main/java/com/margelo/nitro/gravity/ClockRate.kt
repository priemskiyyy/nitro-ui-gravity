package com.margelo.nitro.gravity

/** How often a frame clock calls back. */
internal enum class ClockRate {
  /** Every frame the screen draws, while views move. */
  MOVING,

  /** Enough to notice the phone tilting within a fraction of a second, while the pile rests. */
  RESTING,
}
