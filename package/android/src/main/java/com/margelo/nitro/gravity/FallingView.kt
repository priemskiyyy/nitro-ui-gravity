package com.margelo.nitro.gravity

import android.graphics.Color
import android.os.Build
import android.view.View
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

/** A view while it falls, and what it had before, to give back when it lands where it started. */
internal class FallingView(spec: HybridViewSpec) {
  val view: View = (spec as NativeView).nativeState.view
  private val density = view.resources.displayMetrics.density
  /** The radius NitroUI was asked to round the view's corners by, which may be more than half its shorter side. */
  private val cornerRadius = spec.cornerRadius
  /** Where the view was in the window when it was dropped, which is where its body started, in dp. */
  private val droppedFrame = spec.getFrameInWindow()
  /** The view's own transform when it was dropped. NitroUI sets one for styles such as a scale, and it's kept. */
  private val restingTranslationX = view.translationX
  private val restingTranslationY = view.translationY
  private val restingTranslationZ = view.translationZ
  private val restingRotation = view.rotation
  private val restingSpotShadowColor = spotShadowColor()
  private val restingAmbientShadowColor = ambientShadowColor()
  /** Where layout had the view's centre in its parent when it was dropped, in pixels. */
  private val droppedCenterX = layoutCenterX()
  private val droppedCenterY = layoutCenterY()
  /** Where layout had the view's centre when it was last drawn, to notice layout moving it. */
  private var drawnCenterX = droppedCenterX
  private var drawnCenterY = droppedCenterY
  /** The pose drawn last: how far the view has gone from where it was dropped, in dp, and its turn in radians. */
  private var poseX = 0f
  private var poseY = 0f
  private var poseAngle = 0f
  private val restingLayerType = view.layerType
  /** Where the view was when it started home. */
  private var departureTranslationX = 0f
  private var departureTranslationY = 0f
  private var departureRotation = 0f

  /** The view's own size, which is its body's, in dp. */
  val width = droppedFrame.width.toFloat()
  val height = droppedFrame.height.toFloat()

  /**
   * Writes where the view is in the window and how round its corners are, for its body, into `frames` at `offset`.
   * A radius that isn't a finite number, 0 or more, gives it square corners.
   */
  fun writeFrame(frames: FloatArray, offset: Int) {
    val radius = if (cornerRadius.isFinite()) cornerRadius.coerceAtLeast(0.0) else 0.0
    frames[offset] = droppedFrame.x.toFloat()
    frames[offset + 1] = droppedFrame.y.toFloat()
    frames[offset + 2] = width
    frames[offset + 3] = height
    frames[offset + 4] = radius.toFloat()
  }

  /**
   * Draws the view above its siblings that don't fall, so it passes in front of them. Android draws a view's
   * siblings in order of their height above the screen, and a raised view casts a shadow, which is hidden.
   *
   * The view also gets a layer of its own while it falls. Android draws a view again through its new transform every
   * frame, and that's slow for what NitroUI views hold: text turned to a new angle misses the glyph cache, so every
   * glyph is rasterized again, colour emoji decompressed too, and a box shadow is blurred again. On a cheap phone that
   * took most of each frame, and the views fell at 12 to 25 frames a second. In a layer, the view is drawn once and
   * the layer turns, as iOS turns a view's backing store. A layer clips what's drawn outside its view, so a box
   * shadow is cut to the view's own outline until it lands.
   */
  fun lift() {
    view.translationZ = restingTranslationZ + LIFT
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      view.outlineSpotShadowColor = Color.TRANSPARENT
      view.outlineAmbientShadowColor = Color.TRANSPARENT
    }
    if (restingLayerType == View.LAYER_TYPE_NONE) view.setLayerType(View.LAYER_TYPE_HARDWARE, null)
  }

  /** Draws the view where the pose puts it. */
  fun move(x: Float, y: Float, angle: Float) {
    poseX = x
    poseY = y
    poseAngle = angle
    draw()
  }

  /** Draws the view again if layout has moved it, so it stays where its body is. */
  fun followLayout() {
    if (layoutCenterX() != drawnCenterX || layoutCenterY() != drawnCenterY) draw()
  }

  /** Whether the point, in the window's dp, is on the view where it's drawn now. */
  fun contains(x: Float, y: Float): Boolean {
    val offsetX = x - (droppedFrame.x.toFloat() + width / 2 + poseX)
    val offsetY = y - (droppedFrame.y.toFloat() + height / 2 + poseY)
    // Turned back by the view's own turn, the point is in the view's frame if it's within its half sizes.
    val cosine = cos(-poseAngle)
    val sine = sin(-poseAngle)
    val localX = offsetX * cosine - offsetY * sine
    val localY = offsetX * sine + offsetY * cosine
    return abs(localX) <= width / 2 && abs(localY) <= height / 2
  }

  /** The point at `x` and `y` in the view's own dp, in the window's dp, wherever the view has fallen to. */
  fun pointInWindow(x: Float, y: Float): FloatArray {
    val localX = x - width / 2
    val localY = y - height / 2
    val cosine = cos(poseAngle)
    val sine = sin(poseAngle)
    return floatArrayOf(
      droppedFrame.x.toFloat() + width / 2 + poseX + localX * cosine - localY * sine,
      droppedFrame.y.toFloat() + height / 2 + poseY + localX * sine + localY * cosine,
    )
  }

  /**
   * Notes where the view is as it starts home. Its turn is taken the short way round, so a view that spun many
   * times doesn't spin back as many.
   */
  fun depart() {
    departureTranslationX = view.translationX
    departureTranslationY = view.translationY
    departureRotation = restingRotation + wrapDegrees(view.rotation - restingRotation)
  }

  /** Draws the view `progress` of the way from where it departed to its place, past 1 if it overshoots. */
  fun returnHome(progress: Float) {
    view.translationX = departureTranslationX + (restingTranslationX - departureTranslationX) * progress
    view.translationY = departureTranslationY + (restingTranslationY - departureTranslationY) * progress
    view.rotation = departureRotation + (restingRotation - departureRotation) * progress
  }

  /** Puts back the transform the view had, and the view back among its siblings, once it's home. */
  fun land() {
    view.translationX = restingTranslationX
    view.translationY = restingTranslationY
    view.rotation = restingRotation
    view.translationZ = restingTranslationZ
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      view.outlineSpotShadowColor = restingSpotShadowColor
      view.outlineAmbientShadowColor = restingAmbientShadowColor
    }
    view.setLayerType(restingLayerType, null)
  }

  private fun draw() {
    val centerX = layoutCenterX()
    val centerY = layoutCenterY()
    drawnCenterX = centerX
    drawnCenterY = centerY
    // The translation moves the view from wherever layout has it now, which may not be where it was dropped.
    view.translationX = restingTranslationX + droppedCenterX + poseX * density - centerX
    view.translationY = restingTranslationY + droppedCenterY + poseY * density - centerY
    view.rotation = restingRotation + Math.toDegrees(poseAngle.toDouble()).toFloat()
  }

  private fun layoutCenterX(): Float = view.left + view.width / 2f

  private fun layoutCenterY(): Float = view.top + view.height / 2f

  private fun spotShadowColor(): Int {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return Color.BLACK
    return view.outlineSpotShadowColor
  }

  private fun ambientShadowColor(): Int {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.P) return Color.BLACK
    return view.outlineAmbientShadowColor
  }

  private companion object {
    /** How far a falling view is raised above its siblings, in pixels: enough to be drawn after them, and no more. */
    const val LIFT = 0.01f

    /** `degrees` brought within half a turn either way of 0. */
    fun wrapDegrees(degrees: Float): Float {
      val wrapped = degrees % 360f
      if (wrapped > 180f) return wrapped - 360f
      if (wrapped < -180f) return wrapped + 360f
      return wrapped
    }
  }
}
