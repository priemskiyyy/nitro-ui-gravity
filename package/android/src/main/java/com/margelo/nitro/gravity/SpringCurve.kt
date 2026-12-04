package com.margelo.nitro.gravity

import android.animation.TimeInterpolator
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * A spring's way to rest, squeezed into an animation's time, as iOS animates views home: with a damping ratio of
 * 0.72 it overshoots by about 4% and settles. It ends exactly on 1.
 */
internal class SpringCurve(private val dampingRatio: Float) : TimeInterpolator {
  /** How fast the spring swings, in radians per animation, chosen so it has settled to a thousandth by the end. */
  private val frequency = SETTLED / dampingRatio
  private val dampedFrequency = frequency * sqrt(1 - dampingRatio * dampingRatio)

  override fun getInterpolation(input: Float): Float {
    if (input >= 1f) return 1f
    val decay = exp(-dampingRatio * frequency * input)
    val swing = cos(dampedFrequency * input) + dampingRatio * frequency / dampedFrequency * sin(dampedFrequency * input)
    return 1 - decay * swing
  }

  private companion object {
    /** e to the minus this is a thousandth. */
    const val SETTLED = 6.9f
  }
}
