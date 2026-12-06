package com.margelo.nitro.gravity

/**
 * gravity_core's C functions, through the JNI bridge in android/jni. A world is a handle that only these functions
 * read. Frames cross as five floats each (x, y, width, height and corner radius) and poses as three (x, y and angle),
 * laid out as the C structs are.
 */
internal object PhysicsCore {
  @JvmStatic external fun create(width: Float, height: Float, frames: FloatArray): Long

  @JvmStatic external fun destroy(world: Long)

  @JvmStatic external fun add(world: Long, frames: FloatArray)

  @JvmStatic external fun openEdge(world: Long, edge: Int, pointsPerCentimetre: Float, gap: Float)

  @JvmStatic external fun takeThrow(world: Long, bytes: ByteArray): Int

  @JvmStatic external fun catchThrow(world: Long, edge: Int, bytes: ByteArray): Boolean

  @JvmStatic external fun setGravity(world: Long, x: Float, y: Float)

  @JvmStatic external fun setGravityScale(world: Long, scale: Float)

  @JvmStatic external fun setJolt(world: Long, x: Float, y: Float)

  @JvmStatic external fun setBounciness(world: Long, bounciness: Float)

  @JvmStatic external fun grab(world: Long, index: Int, x: Float, y: Float)

  @JvmStatic external fun drag(world: Long, x: Float, y: Float)

  @JvmStatic external fun release(world: Long)

  @JvmStatic external fun blast(world: Long, x: Float, y: Float)

  @JvmStatic external fun toss(world: Long)

  @JvmStatic external fun attract(world: Long, x: Float, y: Float)

  @JvmStatic external fun stopAttracting(world: Long)

  @JvmStatic external fun pin(world: Long, index: Int, x: Float, y: Float)

  @JvmStatic external fun unpin(world: Long, index: Int)

  @JvmStatic external fun join(world: Long, first: Int, second: Int, x: Float, y: Float)

  @JvmStatic external fun steady(world: Long)

  @JvmStatic external fun sling(world: Long, index: Int)

  @JvmStatic external fun isSlingLoaded(world: Long): Boolean

  @JvmStatic external fun setDensity(world: Long, index: Int, density: Float)

  @JvmStatic external fun setTimeScale(world: Long, scale: Float)

  @JvmStatic external fun impactSpeed(world: Long): Float

  @JvmStatic external fun impactIndex(world: Long): Int

  @JvmStatic external fun advance(world: Long, seconds: Float): Boolean

  @JvmStatic external fun writePoses(world: Long, poses: FloatArray)
}
