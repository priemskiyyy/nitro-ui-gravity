package com.margelo.nitro.gravity

import android.animation.ValueAnimator
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.SweepGradient
import android.graphics.drawable.Drawable
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.view.animation.AccelerateInterpolator
import android.view.animation.DecelerateInterpolator

/**
 * What a black hole looks like under the finger: a dark core inside a spinning ring of colour, in a soft glow, drawn
 * in the window's overlay, above everything in it.
 */
internal class BlackHoleIndicator(private val root: View) : Drawable() {
  private val density = root.resources.displayMetrics.density
  private val glowPaint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val ringPaint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val corePaint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val ringRotation = Matrix()
  /** How far open the black hole is, from 0 to 1, and how big. */
  private var visibility = 0f
  private var scale = CLOSED_SCALE
  private var centerX = 0f
  private var centerY = 0f
  private var animator: ValueAnimator? = null
  private var isShown = false
  /** When the ring started spinning, in milliseconds, or null if it doesn't spin. */
  private var spinStart: Long? = null

  init {
    val radius = SIZE / 2 * density
    glowPaint.shader =
      RadialGradient(
        0f,
        0f,
        radius,
        intArrayOf(color(0x7C4DFF, 0.6f), color(0xFF3D7F, 0.25f), color(0xFF3D7F, 0f)),
        floatArrayOf(0f, 0.45f, 1f),
        Shader.TileMode.CLAMP,
      )
    ringPaint.style = Paint.Style.STROKE
    ringPaint.strokeWidth = RING_WIDTH * density
    ringPaint.shader =
      SweepGradient(0f, 0f, intArrayOf(0xFFFF3D7F.toInt(), 0xFFFFB300.toInt(), 0xFF4BE3A6.toInt(), 0xFF5CB8FF.toInt(), 0xFF7C4DFF.toInt(), 0xFFFF3D7F.toInt()), null)
    corePaint.color = color(0x1C1633, 1f)
  }

  /** Opens the black hole at the point, in the window's pixels, growing out of the finger. */
  fun appear(x: Float, y: Float) {
    if (!isShown) {
      // An overlay redraws only the part of the window a drawable's bounds cover.
      setBounds(0, 0, root.width, root.height)
      (root as ViewGroup).overlay.add(this)
      isShown = true
    }
    move(x, y)
    // With animations off, as for reduced motion, the ring stands still.
    spinStart = if (ValueAnimator.areAnimatorsEnabled()) SystemClock.uptimeMillis() else null
    animate(visibility = 1f, scale = 1f, milliseconds = APPEAR_MILLISECONDS, isOpening = true)
  }

  /** Moves the black hole to the point at once, to stay under the finger. */
  fun move(x: Float, y: Float) {
    centerX = x
    centerY = y
    invalidateSelf()
  }

  /** Closes the black hole into its centre, and takes it out of the window once it's gone. */
  fun disappear() {
    if (!isShown) return
    animate(visibility = 0f, scale = CLOSED_SCALE, milliseconds = DISAPPEAR_MILLISECONDS, isOpening = false)
  }

  override fun draw(canvas: Canvas) {
    if (visibility <= 0f) return
    val alpha = (visibility * 255).toInt()
    glowPaint.alpha = alpha
    ringPaint.alpha = alpha
    corePaint.alpha = alpha
    canvas.save()
    canvas.translate(centerX, centerY)
    canvas.scale(scale, scale)
    canvas.drawCircle(0f, 0f, SIZE / 2 * density, glowPaint)
    // The sweep starts at three o'clock, and iOS's conic gradient at twelve.
    val start = spinStart
    val spin = if (start == null) 0f else (SystemClock.uptimeMillis() - start) % SPIN_MILLISECONDS * 360f / SPIN_MILLISECONDS
    ringRotation.setRotate(spin - 90f)
    ringPaint.shader.setLocalMatrix(ringRotation)
    canvas.drawCircle(0f, 0f, RING_RADIUS * density, ringPaint)
    canvas.drawCircle(0f, 0f, CORE_RADIUS * density, corePaint)
    canvas.restore()
    if (start != null) invalidateSelf()
  }

  override fun setAlpha(alpha: Int) {}

  override fun setColorFilter(colorFilter: ColorFilter?) {}

  @Deprecated("Deprecated in Java")
  override fun getOpacity(): Int = PixelFormat.TRANSLUCENT

  private fun animate(visibility: Float, scale: Float, milliseconds: Long, isOpening: Boolean) {
    animator?.cancel()
    val fromVisibility = this.visibility
    val fromScale = this.scale
    val next = ValueAnimator.ofFloat(0f, 1f)
    next.duration = milliseconds
    next.interpolator = if (isOpening) DecelerateInterpolator() else AccelerateInterpolator()
    next.addUpdateListener { update ->
      val progress = update.animatedValue as Float
      this.visibility = fromVisibility + (visibility - fromVisibility) * progress
      this.scale = fromScale + (scale - fromScale) * progress
      invalidateSelf()
    }
    next.addListener(
      object : android.animation.AnimatorListenerAdapter() {
        private var isCancelled = false

        override fun onAnimationCancel(animation: android.animation.Animator) {
          isCancelled = true
        }

        override fun onAnimationEnd(animation: android.animation.Animator) {
          // A new black hole may have opened while this one closed, and cancelled this.
          if (isOpening || isCancelled) return
          (root as ViewGroup).overlay.remove(this@BlackHoleIndicator)
          isShown = false
          spinStart = null
        }
      },
    )
    animator = next
    next.start()
  }

  private companion object {
    const val SIZE = 160f
    const val RING_RADIUS = 36f
    const val RING_WIDTH = 7f
    const val CORE_RADIUS = 22f
    /** How long the ring takes to turn once. */
    const val SPIN_MILLISECONDS = 900L
    const val APPEAR_MILLISECONDS = 250L
    const val DISAPPEAR_MILLISECONDS = 200L
    /** The scale the black hole opens from and closes to. */
    const val CLOSED_SCALE = 0.25f

    fun color(rgb: Int, alpha: Float): Int = Color.argb((alpha * 255).toInt(), rgb shr 16 and 0xFF, rgb shr 8 and 0xFF, rgb and 0xFF)
  }
}
