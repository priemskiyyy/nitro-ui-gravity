package com.margelo.nitro.gravity

import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorFilter
import android.graphics.Paint
import android.graphics.PixelFormat
import android.graphics.drawable.Drawable
import android.view.View
import android.view.ViewGroup
import kotlin.math.hypot
import kotlin.math.min

/**
 * The band of a sling: two strands from either side of where a view sat, where a slingshot's forks would be, to the
 * view, so pulling the view back stretches them.
 *
 * It's drawn in the overlay of the view's parent, above the views around it that aren't falling, such as a
 * slingshot's stand. An overlay is drawn above every view in the parent, the slung one too, so the strands stop at
 * the view's edge, as if they held it from behind.
 */
internal class SlingBand(private val view: View, private val container: ViewGroup) : Drawable() {
  private val density = view.resources.displayMetrics.density
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val leftForkX: Float
  private val rightForkX: Float
  private val forkY: Float
  /** How far from its centre the view's edge is, taking it as round, in pixels. */
  private val radius = min(view.width, view.height) / 2f

  init {
    val reach = view.width / 2f + FORK_GAP * density
    leftForkX = centerX() - reach
    rightForkX = centerX() + reach
    forkY = centerY()
    paint.color = Color.rgb(107, 41, 74)
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = WIDTH * density
    paint.strokeCap = Paint.Cap.ROUND
    setBounds(0, 0, container.width, container.height)
    container.overlay.add(this)
  }

  /** Draws the strands to the view, wherever it has gone. */
  fun stretch() {
    invalidateSelf()
  }

  fun remove() {
    container.overlay.remove(this)
  }

  override fun draw(canvas: Canvas) {
    drawStrand(canvas, leftForkX)
    drawStrand(canvas, rightForkX)
  }

  override fun setAlpha(alpha: Int) {}

  override fun setColorFilter(colorFilter: ColorFilter?) {}

  @Deprecated("Deprecated in Java")
  override fun getOpacity(): Int = PixelFormat.TRANSLUCENT

  /** Draws a strand from the fork at `forkX` to the view's edge, if the fork is outside it. */
  private fun drawStrand(canvas: Canvas, forkX: Float) {
    val toCenterX = centerX() - forkX
    val toCenterY = centerY() - forkY
    val length = hypot(toCenterX, toCenterY)
    // The round cap reaches half the band's width past the strand's end, so the end is that much short of the edge.
    val shortening = radius + paint.strokeWidth / 2
    if (length <= shortening) return
    val share = (length - shortening) / length
    canvas.drawLine(forkX, forkY, forkX + toCenterX * share, forkY + toCenterY * share, paint)
  }

  // A view turns and scales about its centre, so only layout and translation move it.
  private fun centerX(): Float = view.left + view.width / 2f + view.translationX

  private fun centerY(): Float = view.top + view.height / 2f + view.translationY

  private companion object {
    /** How far past the view's edges the forks are, in dp. */
    const val FORK_GAP = 8f
    const val WIDTH = 6f
  }
}
