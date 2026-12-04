package com.margelo.nitro.gravity

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random

/**
 * The sound of a small wooden block set down hard, made in code so there's no sound file to bundle or license: a
 * click at the instant of contact, then three resonances that ring out, the higher ones faster.
 */
internal object Knock {
  /** The sample rate the knock is made at. Playing it faster or slower raises or lowers its pitch. */
  const val SAMPLE_RATE = 48_000
  /**
   * How long the knock lasts, in seconds: long enough for the lowest resonance to die away even when it's played at a
   * quarter of its pitch, which plays it four times as long.
   */
  private const val DURATION = 0.3
  /**
   * Each resonance's frequency, in hertz, how long it takes to fade to about a third, in seconds, and how loud it
   * starts. The frequencies aren't multiples of each other, which is what makes a knock sound like wood rather than a
   * note.
   */
  private val frequencies = doubleArrayOf(420.0, 1_050.0, 2_380.0)
  private val fades = doubleArrayOf(0.06, 0.03, 0.012)
  private val loudnesses = doubleArrayOf(1.0, 0.5, 0.3)
  /** How long the click takes to fade to about a third, in seconds, and how loud it starts. */
  private const val CLICK_FADE = 0.000_8
  private const val CLICK_LOUDNESS = 0.6
  /** The loudest sample, just short of full scale, so knocks played together rarely clip. */
  private const val PEAK = 0.9f

  /** The knock as one channel of samples. */
  fun makeSamples(): FloatArray {
    val count = (DURATION * SAMPLE_RATE).toInt()
    val samples = FloatArray(count)
    var loudest = 0f
    for (index in 0 until count) {
      val time = index.toDouble() / SAMPLE_RATE
      var sample = CLICK_LOUDNESS * exp(-time / CLICK_FADE) * Random.nextDouble(-1.0, 1.0)
      for (resonance in frequencies.indices) {
        sample += loudnesses[resonance] * exp(-time / fades[resonance]) * sin(2 * PI * frequencies[resonance] * time)
      }
      samples[index] = sample.toFloat()
      loudest = maxOf(loudest, abs(sample.toFloat()))
    }
    val gain = PEAK / loudest
    for (index in 0 until count) samples[index] *= gain
    return samples
  }
}
