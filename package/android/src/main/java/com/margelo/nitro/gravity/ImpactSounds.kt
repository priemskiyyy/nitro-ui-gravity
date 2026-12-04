package com.margelo.nitro.gravity

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import android.os.SystemClock
import kotlin.math.hypot
import kotlin.math.pow
import kotlin.math.sqrt

/**
 * Knocks when views land hard: louder for harder landings, lower for bigger views, and lower still in slow motion,
 * as a slowed recording would sound. One set of voices serves every fall, made the first time one turns its sound
 * on, and kept, so turning it on again is quick.
 *
 * Each voice is an AudioTrack holding the knock, which plays it at a rate that sets its pitch. Android doesn't stop
 * other apps' audio unless an app asks it to, so knocks mix with someone's music.
 */
internal object ImpactSounds {
  /**
   * How many knocks can ring at once. A pile landing knocks many times in a moment, and each new knock cuts off the
   * oldest.
   */
  private const val VOICE_COUNT = 8
  /** The impact, in dp per second, that knocks at full volume, as it taps at full strength. */
  private const val FULL_STRENGTH = 1_500f
  /** The least time between knocks, in milliseconds. Closer together, they'd smear into a rattle. */
  private const val INTERVAL = 30L
  /**
   * The size of view, as its diagonal in dp, that knocks at the knock's own pitch. A view twice as big knocks about a
   * third lower, as a bigger block would.
   */
  private const val REFERENCE_DIAGONAL = 100f
  /** How far pitch goes either way, as a share of the knock's own. */
  private const val LOWEST_PITCH = 0.55f
  private const val HIGHEST_PITCH = 1.8f

  private val voices = ArrayList<AudioTrack>()
  private var users = 0
  private var nextVoice = 0
  private var lastKnock = Long.MIN_VALUE / 2

  /** Makes the voices for a new user, unless they're made already. Each call needs a `removeUser()`. */
  fun addUser() {
    users += 1
    if (users != 1 || voices.isNotEmpty()) return
    // Without audio output the voices can't be made, and falls go on silently.
    runCatching { build() }
  }

  /** Stops knocking once the last user is done. The voices are kept, stopped, for the next. */
  fun removeUser() {
    check(users > 0) { "More users removed than added." }
    users -= 1
  }

  /**
   * Knocks for an impact of `impact` dp per second on a view `width` by `height` dp, at `volume`, from 0 to 1, while
   * time passes at `timeScale` of real time. Too soon after the last knock, it stays quiet.
   */
  fun play(impact: Float, width: Float, height: Float, volume: Float, timeScale: Float) {
    val now = SystemClock.uptimeMillis()
    if (users == 0 || impact <= 0f || now - lastKnock < INTERVAL || voices.isEmpty()) return
    lastKnock = now
    val voice = voices[nextVoice]
    nextVoice = (nextVoice + 1) % voices.size
    // Loudness grows faster than the impact, so soft landings tick and hard ones thud.
    val strength = (impact / FULL_STRENGTH).coerceAtMost(1f)
    val diagonal = hypot(width, height).coerceAtLeast(1f)
    val pitch = sqrt(REFERENCE_DIAGONAL / diagonal).coerceIn(LOWEST_PITCH, HIGHEST_PITCH) * sqrt(timeScale)
    runCatching {
      voice.stop()
      voice.reloadStaticData()
      voice.setPlaybackRate((Knock.SAMPLE_RATE * pitch).toInt())
      voice.setVolume(volume * strength.pow(1.5f))
      voice.play()
    }
  }

  private fun build() {
    val samples = Knock.makeSamples()
    val attributes =
      AudioAttributes.Builder()
        .setUsage(AudioAttributes.USAGE_GAME)
        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
        .build()
    val format =
      AudioFormat.Builder()
        .setEncoding(AudioFormat.ENCODING_PCM_FLOAT)
        .setSampleRate(Knock.SAMPLE_RATE)
        .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
        .build()
    repeat(VOICE_COUNT) {
      val voice =
        AudioTrack.Builder()
          .setAudioAttributes(attributes)
          .setAudioFormat(format)
          .setTransferMode(AudioTrack.MODE_STATIC)
          .setBufferSizeInBytes(samples.size * Float.SIZE_BYTES)
          .build()
      voice.write(samples, 0, samples.size, AudioTrack.WRITE_BLOCKING)
      voices.add(voice)
    }
  }
}
