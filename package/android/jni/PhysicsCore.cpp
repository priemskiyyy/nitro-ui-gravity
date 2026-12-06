// The JNI side of PhysicsCore.kt: each function passes its arguments straight to gravity_core. Frames and poses
// cross as float arrays laid out as the C structs are, five floats a frame and three a pose, so a frame's poses
// cross in one call, whatever the number of views.

#include <jni.h>

#include "gravity_core.h"

namespace {

GravityWorld *world(jlong handle) {
  return reinterpret_cast<GravityWorld *>(handle);
}

static_assert(sizeof(GravityFrame) == 5 * sizeof(float), "a frame is five floats");
static_assert(sizeof(GravityPose) == 3 * sizeof(float), "a pose is three floats");

} // namespace

extern "C" {

JNIEXPORT jlong JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_create(JNIEnv *env, jclass, jfloat width,
                                                                          jfloat height, jfloatArray frames) {
  const jsize count = env->GetArrayLength(frames) / 5;
  auto *values = static_cast<float *>(env->GetPrimitiveArrayCritical(frames, nullptr));
  GravityWorld *created =
      gravity_world_create(width, height, reinterpret_cast<const GravityFrame *>(values), static_cast<size_t>(count));
  env->ReleasePrimitiveArrayCritical(frames, values, JNI_ABORT);
  return reinterpret_cast<jlong>(created);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_destroy(JNIEnv *, jclass, jlong handle) {
  gravity_world_destroy(world(handle));
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_add(JNIEnv *env, jclass, jlong handle,
                                                                      jfloatArray frames) {
  const jsize count = env->GetArrayLength(frames) / 5;
  auto *values = static_cast<float *>(env->GetPrimitiveArrayCritical(frames, nullptr));
  gravity_world_add(world(handle), reinterpret_cast<const GravityFrame *>(values), static_cast<size_t>(count));
  env->ReleasePrimitiveArrayCritical(frames, values, JNI_ABORT);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_setGravity(JNIEnv *, jclass, jlong handle,
                                                                             jfloat x, jfloat y) {
  gravity_world_set_gravity(world(handle), x, y);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_setGravityScale(JNIEnv *, jclass, jlong handle,
                                                                                  jfloat scale) {
  gravity_world_set_gravity_scale(world(handle), scale);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_setJolt(JNIEnv *, jclass, jlong handle, jfloat x,
                                                                          jfloat y) {
  gravity_world_set_jolt(world(handle), x, y);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_setBounciness(JNIEnv *, jclass, jlong handle,
                                                                                jfloat bounciness) {
  gravity_world_set_bounciness(world(handle), bounciness);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_grab(JNIEnv *, jclass, jlong handle, jint index,
                                                                       jfloat x, jfloat y) {
  gravity_world_grab(world(handle), static_cast<size_t>(index), x, y);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_drag(JNIEnv *, jclass, jlong handle, jfloat x,
                                                                       jfloat y) {
  gravity_world_drag(world(handle), x, y);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_release(JNIEnv *, jclass, jlong handle) {
  gravity_world_release(world(handle));
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_blast(JNIEnv *, jclass, jlong handle, jfloat x,
                                                                        jfloat y) {
  gravity_world_blast(world(handle), x, y);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_toss(JNIEnv *, jclass, jlong handle) {
  gravity_world_toss(world(handle));
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_attract(JNIEnv *, jclass, jlong handle, jfloat x,
                                                                          jfloat y) {
  gravity_world_attract(world(handle), x, y);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_stopAttracting(JNIEnv *, jclass, jlong handle) {
  gravity_world_stop_attracting(world(handle));
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_pin(JNIEnv *, jclass, jlong handle, jint index,
                                                                      jfloat x, jfloat y) {
  gravity_world_pin(world(handle), static_cast<size_t>(index), x, y);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_unpin(JNIEnv *, jclass, jlong handle,
                                                                        jint index) {
  gravity_world_unpin(world(handle), static_cast<size_t>(index));
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_join(JNIEnv *, jclass, jlong handle, jint first,
                                                                       jint second, jfloat x, jfloat y) {
  gravity_world_join(world(handle), static_cast<size_t>(first), static_cast<size_t>(second), x, y);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_steady(JNIEnv *, jclass, jlong handle) {
  gravity_world_steady(world(handle));
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_sling(JNIEnv *, jclass, jlong handle,
                                                                        jint index) {
  gravity_world_sling(world(handle), static_cast<size_t>(index));
}

JNIEXPORT jboolean JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_isSlingLoaded(JNIEnv *, jclass,
                                                                                    jlong handle) {
  return gravity_world_is_sling_loaded(world(handle)) ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_setDensity(JNIEnv *, jclass, jlong handle,
                                                                             jint index, jfloat density) {
  gravity_world_set_density(world(handle), static_cast<size_t>(index), density);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_setTimeScale(JNIEnv *, jclass, jlong handle,
                                                                               jfloat scale) {
  gravity_world_set_time_scale(world(handle), scale);
}

JNIEXPORT jfloat JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_impactSpeed(JNIEnv *, jclass, jlong handle) {
  return gravity_world_impact(world(handle)).speed;
}

JNIEXPORT jint JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_impactIndex(JNIEnv *, jclass, jlong handle) {
  return static_cast<jint>(gravity_world_impact(world(handle)).index);
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_openEdge(JNIEnv *, jclass, jlong handle, jint edge,
                                                                           jfloat pointsPerCentimetre, jfloat gap) {
  gravity_world_open_edge(world(handle), static_cast<uint32_t>(edge), pointsPerCentimetre, gap);
}

// The edge the throw went out through, or -1 if there's no throw to take.
JNIEXPORT jint JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_takeThrow(JNIEnv *env, jclass, jlong handle,
                                                                            jbyteArray bytes) {
  uint32_t edge = 0;
  uint8_t buffer[GRAVITY_THROW_SIZE];
  if (!gravity_world_take_throw(world(handle), &edge, buffer)) {
    return -1;
  }
  env->SetByteArrayRegion(bytes, 0, GRAVITY_THROW_SIZE, reinterpret_cast<const jbyte *>(buffer));
  return static_cast<jint>(edge);
}

JNIEXPORT jboolean JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_catchThrow(JNIEnv *env, jclass, jlong handle,
                                                                                 jint edge, jbyteArray bytes) {
  if (env->GetArrayLength(bytes) != GRAVITY_THROW_SIZE) {
    return JNI_FALSE;
  }
  uint8_t buffer[GRAVITY_THROW_SIZE];
  env->GetByteArrayRegion(bytes, 0, GRAVITY_THROW_SIZE, reinterpret_cast<jbyte *>(buffer));
  return gravity_world_catch(world(handle), static_cast<uint32_t>(edge), buffer) ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT jboolean JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_advance(JNIEnv *, jclass, jlong handle,
                                                                              jfloat seconds) {
  return gravity_world_advance(world(handle), seconds) ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT void JNICALL Java_com_margelo_nitro_gravity_PhysicsCore_writePoses(JNIEnv *env, jclass, jlong handle,
                                                                             jfloatArray poses) {
  const jsize count = env->GetArrayLength(poses) / 3;
  auto *values = static_cast<float *>(env->GetPrimitiveArrayCritical(poses, nullptr));
  gravity_world_write_poses(world(handle), reinterpret_cast<GravityPose *>(values), static_cast<size_t>(count));
  env->ReleasePrimitiveArrayCritical(poses, values, 0);
}

} // extern "C"
