package com.margelo.nitro.gravity

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.ValueAnimator
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup
import com.margelo.nitro.core.Promise
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView

/**
 * Views falling under physics: a world with a body for each, stepped once a display frame, until they're restored.
 * Every frame drawn while something moves is kept, so the fall can be rewound.
 */
class HybridFall internal constructor(views: Array<HybridViewSpec>, private val root: View) : HybridFallSpec() {
  private val density = root.resources.displayMetrics.density
  private var views: List<FallingView> = views.map { FallingView(it) }
  private val world = PhysicsWorld(root.width / density, root.height / density, frames(this.views))
  /** Where each view has gone, written by the world every frame into the same array: x, y and angle for each. */
  private var poses = FloatArray(this.views.size * PhysicsWorld.POSE_SIZE)
  private var clock: FrameClock? = null
  private val history = PoseHistory()
  /** The clock that plays a rewind, while one plays. */
  private var playback: FrameClock? = null
  private var grabGesture: GrabGesture? = null
  private var blackHoleGesture: BlackHoleGesture? = null
  /** The band drawn to the view in the sling, until the sling throws it or lets it fall. */
  private var slingBand: SlingBand? = null
  private val haptics = ImpactHaptics(root)
  /** How fast time passes in the world, as a share of real time. */
  private var timeScale = 1f
  private var soundVolume = 0f
  /** Whether this fall keeps the shared sound voices, which it does while its sound is on. */
  private var isUsingSounds = false
  /** Whether anything moved in the last frame. Once nothing has, poses stay as they are until something wakes the views. */
  private var isMoving = true
  /** The promise of the views' way back, once it has begun. Restoring again returns it. */
  private var restoration: Promise<Unit>? = null

  /** The group views are thrown through, once an edge is open, until the fall is restored. */
  private var group: HybridGroup? = null

  /** The id of the phone each open edge faces, by `Edge.value`. */
  private val neighbours = mutableMapOf<Int, String>()

  private val grabbing =
    object : GrabGestureDelegate {
      override fun indexOfView(x: Float, y: Float): Int? = topmostViewAt(x, y)

      override fun grab(index: Int, x: Float, y: Float) {
        world.grab(index, x, y)
        wake()
      }

      override fun drag(x: Float, y: Float) = world.drag(x, y)

      override fun release() = world.release()
    }

  private val attracting =
    object : BlackHoleGestureDelegate {
      override fun isEmptySpace(x: Float, y: Float): Boolean {
        if (topmostViewAt(x, y) != null) return false
        // Whatever is under the finger keeps the touch if it, or anything it's in, takes touches of its own.
        return !takesTouches(root, x * density, y * density)
      }

      override fun attract(x: Float, y: Float) {
        world.attract(x, y)
        wake()
      }

      override fun stopAttracting() = world.stopAttracting()
    }

  init {
    for (view in this.views) view.lift()
    DeviceMotion.addUser()
    ActiveFalls.insert(this)
    val touches = WindowTouches.of(AndroidHost.activity.window)
    val touchSlop = ViewConfiguration.get(root.context).scaledTouchSlop.toFloat()
    grabGesture = GrabGesture(touches, density, touchSlop, grabbing)
    blackHoleGesture = BlackHoleGesture(touches, root, density, touchSlop, attracting)
    val clock = FrameClock { seconds -> advance(seconds) }
    clock.start()
    this.clock = clock
  }

  /** Whether `view` is one of the views falling here. */
  internal fun isDropping(view: View): Boolean = views.any { it.view === view }

  override fun add(views: Array<HybridViewSpec>) {
    checkMainThread()
    check(restoration == null) { "Views can't join a fall that's being restored." }
    val added = rootForDropping(views.map { (it as NativeView).nativeState.view })
    require(added === root) { "Views can join only a fall in their own window." }
    val falling = views.map { FallingView(it) }
    world.add(frames(falling))
    for (view in falling) view.lift()
    this.views = this.views + falling
    poses = poses.copyOf(this.views.size * PhysicsWorld.POSE_SIZE)
    wake()
  }

  override fun blast(x: Double, y: Double) {
    checkMainThread()
    require(x.isFinite() && y.isFinite()) { "A blast needs a finite point." }
    // Once the views are flying back, the world isn't stepped any more, so a blast moves nothing.
    world.blast(x.toFloat(), y.toFloat())
    wake()
  }

  override fun toss() {
    checkMainThread()
    world.toss()
    wake()
  }

  override fun pin(view: HybridViewSpec, x: Double, y: Double) {
    checkMainThread()
    require(x.isFinite() && y.isFinite()) { "A pin needs a finite point." }
    val index = indexOf(view)
    // The point is found wherever the view has fallen to.
    val point = views[index].pointInWindow(x.toFloat(), y.toFloat())
    world.pin(index, point[0], point[1])
    wake()
  }

  override fun unpin(view: HybridViewSpec) {
    checkMainThread()
    world.unpin(indexOf(view))
    wake()
  }

  override fun join(view: HybridViewSpec, other: HybridViewSpec, x: Double, y: Double) {
    checkMainThread()
    require(x.isFinite() && y.isFinite()) { "A joint needs a finite point." }
    val first = indexOf(view)
    val second = indexOf(other)
    require(first != second) { "A view can't be joined to itself." }
    // The point is on the first view, found wherever it has fallen to, as a pin's is.
    val point = views[first].pointInWindow(x.toFloat(), y.toFloat())
    world.join(first, second, point[0], point[1])
    wake()
  }

  override fun steady() {
    checkMainThread()
    world.steady()
  }

  override fun sling(view: HybridViewSpec) {
    checkMainThread()
    // Nothing would stretch or take away the band once the views start home.
    check(restoration == null) { "A view can't go in the sling while the fall is being restored." }
    val index = indexOf(view)
    val slung = views[index].view
    // A view on screen is always in another, if only the window's root.
    val container = slung.parent as? ViewGroup ?: return
    world.sling(index)
    slingBand?.remove()
    slingBand = SlingBand(slung, container)
    wake()
  }

  // Nothing moves until something hits the view, so a resting pile sleeps on.
  override fun setDensity(view: HybridViewSpec, density: Double) {
    checkMainThread()
    require(density.isFinite() && density > 0) { "A density must be a finite number more than 0." }
    world.setDensity(density.toFloat(), indexOf(view))
  }

  override fun setTimeScale(scale: Double) {
    checkMainThread()
    // Rust keeps the scale as a 32-bit float, which a Double too small for one would reach as 0.
    val narrowedScale = scale.toFloat()
    require(narrowedScale > 0 && narrowedScale <= 1) {
      "Time's scale must be more than 0 and at most 1, as a 32-bit float."
    }
    timeScale = narrowedScale
    world.setTimeScale(timeScale)
  }

  override fun setSoundVolume(volume: Double) {
    checkMainThread()
    require(volume in 0.0..1.0) { "Volume goes from 0 to 1." }
    soundVolume = volume.toFloat()
    updateSoundUse()
  }

  override fun openEdge(edge: Edge, group: HybridGroupSpec, phone: String, gap: Double) {
    checkMainThread()
    check(restoration == null) { "An edge can't open while the fall is being restored." }
    check(edge.value !in neighbours) { "An edge opens once." }
    require(gap.isFinite() && gap >= 0) { "A gap must be a finite number of centimetres, 0 or more." }
    require(group is HybridGroup) { "Only a group from Gravity.join can open an edge." }
    require(this.group == null || this.group === group) { "A fall's edges open onto one group." }
    require(phone != group.id) { "An edge opens onto another phone, not this one." }
    // Layout's units are density-independent pixels: the screen's real pixels over its density.
    val metrics = root.resources.displayMetrics
    world.openEdge(edge.value, metrics.xdpi / metrics.density / CENTIMETRES_PER_INCH, gap.toFloat())
    neighbours[edge.value] = phone
    this.group = group
    group.catcher = this
    wake()
  }

  /** Catches a view the phone `from` threw, through the edge facing it, unless none does or the views are going home. */
  internal fun catchThrow(bytes: ByteArray, from: String) {
    checkMainThread()
    if (restoration != null) return
    val edge = neighbours.entries.firstOrNull { it.value == from }?.key ?: return
    if (!world.catchThrow(edge, bytes)) return
    wake()
  }

  override fun getFrameRate(): Double {
    checkMainThread()
    // The clock stops when the views start back.
    return clock?.frameRate ?: 0.0
  }

  override fun setGravityScale(scale: Double) {
    checkMainThread()
    // Rust keeps the scale as a 32-bit float, which a Double too big for one would reach as infinity.
    val narrowedScale = scale.toFloat()
    require(narrowedScale.isFinite() && narrowedScale >= 0) {
      "Gravity's scale must be 0 or more, and finite as a 32-bit float."
    }
    world.setGravityScale(narrowedScale)
    wake()
  }

  override fun setBounciness(bounciness: Double) {
    checkMainThread()
    require(bounciness in 0.0..1.0) { "Bounciness goes from 0 to 1." }
    world.setBounciness(bounciness.toFloat())
  }

  override fun restore(): Promise<Unit> {
    checkMainThread()
    val existing = restoration
    if (existing != null) return existing
    val promise = stopFalling()
    flyHome(RESTORE_MILLISECONDS, promise)
    return promise
  }

  override fun rewind(): Promise<Unit> {
    checkMainThread()
    val existing = restoration
    if (existing != null) return existing
    val promise = stopFalling()
    if (history.isEmpty) {
      flyHome(RESTORE_MILLISECONDS, promise)
      return promise
    }
    val rewind = Rewind(history)
    val playback = FrameClock { seconds -> play(rewind, seconds, promise) }
    playback.start()
    this.playback = playback
    return promise
  }

  /**
   * The world's own memory, which JavaScript can't see: roughly what Rapier keeps for each body, and the frames kept
   * for a rewind.
   */
  override val memorySize: Long
    get() = views.size * PhysicsWorld.APPROXIMATE_BYTES_PER_BODY + history.memorySize

  /** The index of `view` among the views falling here. */
  private fun indexOf(view: HybridViewSpec): Int {
    val target = (view as NativeView).nativeState.view
    val index = views.indexOfFirst { it.view === target }
    require(index >= 0) { "Only a view falling here can be pinned, joined, weighed or slung." }
    return index
  }

  /** The index of the falling view drawn topmost at the point, in the window's dp, or null if there's none. */
  private fun topmostViewAt(x: Float, y: Float): Int? {
    val index = views.indexOfLast { it.contains(x, y) }
    if (index < 0) return null
    return index
  }

  /** Stops the world and everything that acts on it, and returns the promise of the views' way back. */
  private fun stopFalling(): Promise<Unit> {
    val promise = Promise<Unit>()
    restoration = promise
    clock?.stop()
    clock = null
    grabGesture?.remove()
    grabGesture = null
    blackHoleGesture?.remove()
    blackHoleGesture = null
    slingBand?.remove()
    slingBand = null
    if (group?.catcher === this) group?.catcher = null
    group = null
    neighbours.clear()
    updateSoundUse()
    return promise
  }

  /** Draws the next frame of `rewind`, and once it has played to the start, settles the views into place. */
  private fun play(rewind: Rewind, seconds: Double, promise: Promise<Unit>) {
    val frame = rewind.advance(seconds)
    for ((index, view) in views.withIndex()) {
      val offset = index * PhysicsWorld.POSE_SIZE
      // A view that joined after the frame was drawn has no pose in it, which puts it where it joined.
      if (offset + 2 >= frame.size) {
        view.move(0f, 0f, 0f)
        continue
      }
      view.move(frame[offset], frame[offset + 1], frame[offset + 2])
    }
    if (!rewind.isFinished) return
    playback?.stop()
    playback = null
    flyHome(SETTLE_MILLISECONDS, promise)
  }

  /** Animates every view back to its place, from wherever it is, then resolves `promise`. */
  private fun flyHome(milliseconds: Long, promise: Promise<Unit>) {
    for (view in views) view.depart()
    val animator = ValueAnimator.ofFloat(0f, 1f)
    animator.duration = milliseconds
    animator.interpolator = SpringCurve(DAMPING_RATIO)
    animator.addUpdateListener { update ->
      val progress = update.animatedValue as Float
      for (view in views) view.returnHome(progress)
    }
    animator.addListener(
      object : AnimatorListenerAdapter() {
        override fun onAnimationEnd(animation: Animator) {
          for (view in views) view.land()
          DeviceMotion.removeUser()
          ActiveFalls.remove(this@HybridFall)
          promise.resolve(Unit)
        }
      },
    )
    animator.start()
  }

  /** Keeps the shared sound voices while this fall has its sound on and isn't being restored. */
  private fun updateSoundUse() {
    val shouldUseSounds = soundVolume > 0 && restoration == null
    if (shouldUseSounds == isUsingSounds) return
    isUsingSounds = shouldUseSounds
    if (shouldUseSounds) {
      ImpactSounds.addUser()
      return
    }
    ImpactSounds.removeUser()
  }

  /** Simulates at full frame rate from the next frame, as something may have set views moving. */
  private fun wake() {
    isMoving = true
    clock?.rate = ClockRate.MOVING
  }

  private fun advance(seconds: Double) {
    world.setGravity(DeviceMotion.gravityX, DeviceMotion.gravityY)
    world.setJolt(DeviceMotion.joltX, DeviceMotion.joltY)
    val wasMoving = isMoving
    isMoving = world.advance(seconds.toFloat())
    sendThrows()
    if (isMoving != wasMoving) clock?.rate = if (isMoving) ClockRate.MOVING else ClockRate.RESTING
    // The frame views come to rest in still draws them, since the steps that stopped them moved them a little.
    if (!isMoving && !wasMoving) {
      for (view in views) view.followLayout()
      return
    }
    feel(world.impactSpeed)
    world.writePoses(poses)
    history.record(poses, seconds)
    for ((index, view) in views.withIndex()) {
      val offset = index * PhysicsWorld.POSE_SIZE
      view.move(poses[offset], poses[offset + 1], poses[offset + 2])
    }
    stretchBand()
  }

  /**
   * Sends each view thrown out through an open edge to the phone beyond it, or, while that phone isn't linked, catches
   * it straight back, so it comes in again where it went out.
   */
  private fun sendThrows() {
    while (true) {
      val thrown = world.takeThrow() ?: return
      val phone = neighbours[thrown.edge]
      val isSent = phone != null && group?.sendThrow(thrown.bytes, phone) == true
      if (!isSent) world.catchThrow(thrown.edge, thrown.bytes)
    }
  }

  /**
   * Stretches the sling's band to the view in it, wherever the view has gone, or takes the band away once the sling
   * has thrown the view or let it fall.
   */
  private fun stretchBand() {
    val band = slingBand ?: return
    if (!world.isSlingLoaded) {
      band.remove()
      slingBand = null
      return
    }
    band.stretch()
  }

  /** Taps the phone and knocks for a hard impact, lower for a bigger view. */
  private fun feel(speed: Float) {
    if (speed <= 0f) return
    haptics.feel(speed)
    if (!isUsingSounds) return
    val view = views[world.impactIndex]
    ImpactSounds.play(speed, view.width, view.height, soundVolume, timeScale)
  }

  // Nitrogen's spec reaches a fall's static members through its companion, and a fall has none for JavaScript.
  companion object : HybridFallSpec.Companion {
    /** How long views take to fly home when the fall is restored, and to settle into place after a rewind. */
    private const val RESTORE_MILLISECONDS = 700L

    private const val CENTIMETRES_PER_INCH = 2.54f
    private const val SETTLE_MILLISECONDS = 300L
    /** How springy the way home is, as iOS animates it. */
    private const val DAMPING_RATIO = 0.72f

    /** The frames of `views`, for their bodies, one after another. */
    private fun frames(views: List<FallingView>): FloatArray {
      val frames = FloatArray(views.size * PhysicsWorld.FRAME_SIZE)
      for ((index, view) in views.withIndex()) view.writeFrame(frames, index * PhysicsWorld.FRAME_SIZE)
      return frames
    }
  }
}
