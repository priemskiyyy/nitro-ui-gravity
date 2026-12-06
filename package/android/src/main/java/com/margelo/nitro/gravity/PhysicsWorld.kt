package com.margelo.nitro.gravity

/**
 * A GravityCore world, destroyed with this object. Every call crosses into Rust once, whatever the number of views.
 * Coordinates are the window's, in density-independent pixels, as NitroUI's layout uses, so falls feel the same as on
 * iOS, where they're points.
 */
internal class PhysicsWorld(width: Float, height: Float, frames: FloatArray) {
  private val world = PhysicsCore.create(width, height, frames)

  /** Points gravity along `x` and `y`, in units of full gravity on the screen's axes. */
  fun setGravity(x: Float, y: Float) = PhysicsCore.setGravity(world, x, y)

  /** Sets how strongly gravity pulls, as a share of its usual strength. */
  fun setGravityScale(scale: Float) = PhysicsCore.setGravityScale(world, scale)

  /** Sets the pull of the phone's own motion, in units of full gravity on the screen's axes. */
  fun setJolt(x: Float, y: Float) = PhysicsCore.setJolt(world, x, y)

  /** Sets the share of its speed a view keeps when it bounces, from 0 to 1. */
  fun setBounciness(bounciness: Float) = PhysicsCore.setBounciness(world, bounciness)

  /** Adds a body for each of `frames`. Their poses come after the others'. */
  fun add(frames: FloatArray) = PhysicsCore.add(world, frames)

  /** Holds the view at `index` by the point at `x` and `y`, letting go of any other. */
  fun grab(index: Int, x: Float, y: Float) = PhysicsCore.grab(world, index, x, y)

  /** Moves the finger holding a view. */
  fun drag(x: Float, y: Float) = PhysicsCore.drag(world, x, y)

  /** Lets go of the view held, which keeps its speed. */
  fun release() = PhysicsCore.release(world)

  /** Pushes every view away from the point, harder the nearer it is. */
  fun blast(x: Float, y: Float) = PhysicsCore.blast(world, x, y)

  /** Throws every view up into the air, each at its own speed. */
  fun toss() = PhysicsCore.toss(world)

  /** Puts a black hole at the point, or moves it there. */
  fun attract(x: Float, y: Float) = PhysicsCore.attract(world, x, y)

  /** Takes the black hole away. */
  fun stopAttracting() = PhysicsCore.stopAttracting(world)

  /** Pins the view at `index` where the point is now, so it swings round the pin and hangs from it. */
  fun pin(index: Int, x: Float, y: Float) = PhysicsCore.pin(world, index, x, y)

  /** Takes every pin out of the view at `index`, and every joint between it and another view. */
  fun unpin(index: Int) = PhysicsCore.unpin(world, index)

  /** Joins the views at `first` and `second`, which must differ, where the point is now. */
  fun join(first: Int, second: Int, x: Float, y: Float) = PhysicsCore.join(world, first, second, x, y)

  /** Stops every view where it is, without speed or spin. */
  fun steady() = PhysicsCore.steady(world)

  /** Puts the view at `index` in the sling where it is now, and lets the one in it already fall out. */
  fun sling(index: Int) = PhysicsCore.sling(world, index)

  /** Whether a view is in the sling, waiting to be thrown. */
  val isSlingLoaded: Boolean
    get() = PhysicsCore.isSlingLoaded(world)

  /** Sets how heavy the view at `index` is for its size, as a share of the usual, finite and more than 0. */
  fun setDensity(density: Float, index: Int) = PhysicsCore.setDensity(world, index, density)

  /** Sets how fast time passes in the world, as a share of real time, more than 0 and at most 1. */
  fun setTimeScale(scale: Float) = PhysicsCore.setTimeScale(world, scale)

  /** The speed of the hardest impact in the last advance, or 0 if none was hard enough to feel. */
  val impactSpeed: Float
    get() = PhysicsCore.impactSpeed(world)

  /** The index of the view the hardest impact in the last advance hit. */
  val impactIndex: Int
    get() = PhysicsCore.impactIndex(world)

  /** Simulates `seconds` more, and returns whether any view is still moving. */
  fun advance(seconds: Float): Boolean = PhysicsCore.advance(world, seconds)

  /**
   * Opens the wall along `edge`, as `Edge.value` numbers it, onto another phone's screen, which starts `gap`
   * centimetres beyond it, on this screen of `pointsPerCentimetre`. Views going out through it are thrown, and views
   * beyond it wait.
   */
  fun openEdge(edge: Int, pointsPerCentimetre: Float, gap: Float) =
    PhysicsCore.openEdge(world, edge, pointsPerCentimetre, gap)

  /**
   * The oldest view thrown out through an open edge that hasn't been taken, if any: the edge, as `Edge.value` numbers
   * it, and the bytes to send to the phone beyond it.
   */
  fun takeThrow(): Thrown? {
    val bytes = ByteArray(THROW_SIZE)
    val edge = PhysicsCore.takeThrow(world, bytes)
    return if (edge < 0) null else Thrown(edge, bytes)
  }

  /** Catches a throw from the phone beyond `edge`, and returns whether a view came in. */
  fun catchThrow(edge: Int, bytes: ByteArray): Boolean = PhysicsCore.catchThrow(world, edge, bytes)

  /** Writes each view's pose into `poses`, which must have three floats per view. */
  fun writePoses(poses: FloatArray) = PhysicsCore.writePoses(world, poses)

  // A fall's handle can outlive its restoring, and JavaScript may still call it, so the world goes only with it.
  @Suppress("ProtectedInFinal")
  protected fun finalize() {
    PhysicsCore.destroy(world)
  }

  companion object {
    /** Roughly what Rapier keeps for one body and its collider, for `memorySize`. */
    const val APPROXIMATE_BYTES_PER_BODY = 2_048L

    /** How many floats a frame takes, and a pose. */
    const val FRAME_SIZE = 5
    const val POSE_SIZE = 3

    /** How many bytes a throw takes, as `GRAVITY_THROW_SIZE` says. */
    const val THROW_SIZE = 32
  }
}
