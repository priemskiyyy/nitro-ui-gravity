package com.margelo.nitro.gravity

import android.os.SystemClock
import android.view.HapticFeedbackConstants
import android.view.View

/**
 * Taps the phone when views land hard, harder for harder landings, but never so often that the taps blur into a buzz.
 *
 * Android's haptic feedback needs no permission, and follows the phone's own setting for touch vibration. It can't be
 * set to a strength, so harder landings get the stronger of its effects instead.
 */
internal class ImpactHaptics(private val view: View) {
  private var lastTap = Long.MIN_VALUE / 2

  /** Taps for an impact of `impact` dp per second, unless it's 0 or comes too soon after the last tap. */
  fun feel(impact: Float) {
    val now = SystemClock.uptimeMillis()
    if (impact <= 0f || now - lastTap < INTERVAL) return
    lastTap = now
    val strength = impact / FULL_STRENGTH
    view.performHapticFeedback(effect(strength))
  }

  private fun effect(strength: Float): Int {
    if (strength < SOFT) return HapticFeedbackConstants.CLOCK_TICK
    if (strength < HARD) return HapticFeedbackConstants.CONTEXT_CLICK
    return HapticFeedbackConstants.VIRTUAL_KEY
  }

  private companion object {
    /** The impact, in dp per second, that taps at full strength. A view dropped from the top of the screen lands at about 1,600. */
    const val FULL_STRENGTH = 1_500f
    /** Where the softest effect gives way to a firmer one, and that to the firmest, as shares of full strength. */
    const val SOFT = 0.4f
    const val HARD = 0.75f
    /** The least time between taps, in milliseconds: twenty taps a second, about as fast as a finger tells them apart. */
    const val INTERVAL = 50L
  }
}
