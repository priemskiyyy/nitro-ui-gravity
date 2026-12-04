package com.margelo.nitro.gravity

import android.content.Context
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import com.margelo.nitro.renderer.AndroidHost
import kotlin.math.sqrt

/**
 * The phone's motion sensors, shared by every fall and shake listener. They run only while something uses them.
 * Readings arrive on the main thread: each is a few numbers, and everything that reads them lives there.
 *
 * Android reads gravity as the push that holds the phone up, so its signs are the opposite of iOS's, and in metres per
 * second squared, so it's divided by standard gravity. Phones without a gyroscope, such as many cheap ones, still
 * have gravity and linear acceleration, worked out from the accelerometer. A phone without them at all splits the
 * accelerometer's reading here, with a low-pass filter.
 */
internal object DeviceMotion : SensorEventListener {
  /**
   * How hard a jolt must be to count as a shake, in units of gravity, on top of gravity itself. Walking or putting the
   * phone down stays below it.
   */
  private const val SHAKE_THRESHOLD = 2.0
  /** How long after a shake the next one counts, in nanoseconds. One shake jolts the phone back and forth several times. */
  private const val SHAKE_COOLDOWN = 1_000_000_000L
  /** How often to read the sensors, in microseconds: 60 times a second. */
  private const val INTERVAL = 16_667
  /** How much of each new accelerometer reading goes into gravity, when the phone has only an accelerometer. */
  private const val FILTER = 0.1f

  private var users = 0
  private val shakeListeners = LinkedHashMap<Int, () -> Unit>()
  private var nextListenerId = 0
  private var lastShake = Long.MIN_VALUE / 2
  private var manager: SensorManager? = null
  private var isFiltering = false
  private val filteredGravity = floatArrayOf(0f, SensorManager.STANDARD_GRAVITY, 0f)

  /**
   * Gravity on the screen's axes, in units of full gravity: (0, 1) while the phone stands upright, and about (0, 0)
   * while it lies flat. Without sensors, as on an emulator, it stays straight down.
   */
  var gravityX = 0f
    private set
  var gravityY = 1f
    private set

  /**
   * The pull of the phone's own motion on the screen's axes, in units of full gravity. What an accelerometer reads,
   * gravity and this together, is what loose things in the phone feel.
   */
  var joltX = 0f
    private set
  var joltY = 0f
    private set

  /** Starts the sensors for a new user, unless they're running already. Each call needs a `removeUser()`. */
  fun addUser() {
    users += 1
    if (users != 1) return
    val sensors = AndroidHost.context.applicationContext.getSystemService(Context.SENSOR_SERVICE) as? SensorManager ?: return
    manager = sensors
    val gravity = sensors.getDefaultSensor(Sensor.TYPE_GRAVITY)
    val linear = sensors.getDefaultSensor(Sensor.TYPE_LINEAR_ACCELERATION)
    if (gravity != null && linear != null) {
      isFiltering = false
      sensors.registerListener(this, gravity, INTERVAL)
      sensors.registerListener(this, linear, INTERVAL)
      return
    }
    val accelerometer = sensors.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) ?: return
    isFiltering = true
    sensors.registerListener(this, accelerometer, INTERVAL)
  }

  /** Stops the sensors once their last user is done. */
  fun removeUser() {
    check(users > 0) { "More users removed than added." }
    users -= 1
    if (users != 0) return
    manager?.unregisterListener(this)
    manager = null
  }

  /** Calls `listener` on each shake until it's removed, and returns its id for removing it. */
  fun addShakeListener(listener: () -> Unit): Int {
    val id = nextListenerId
    nextListenerId += 1
    shakeListeners[id] = listener
    addUser()
    return id
  }

  /** Stops calling a listener. Removing it twice does nothing more. */
  fun removeShakeListener(id: Int) {
    if (shakeListeners.remove(id) == null) return
    removeUser()
  }

  override fun onSensorChanged(event: SensorEvent) {
    val type = event.sensor.type
    if (type == Sensor.TYPE_GRAVITY) {
      setGravity(event.values[0], event.values[1])
      return
    }
    if (type == Sensor.TYPE_LINEAR_ACCELERATION) {
      receiveJolt(event.values[0], event.values[1], event.values[2], event.timestamp)
      return
    }
    if (type != Sensor.TYPE_ACCELEROMETER || !isFiltering) return
    for (axis in 0..2) filteredGravity[axis] += (event.values[axis] - filteredGravity[axis]) * FILTER
    setGravity(filteredGravity[0], filteredGravity[1])
    receiveJolt(
      event.values[0] - filteredGravity[0],
      event.values[1] - filteredGravity[1],
      event.values[2] - filteredGravity[2],
      event.timestamp,
    )
  }

  override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) {}

  // Android's y points to the top of the phone, and the screen's y points down.
  private fun setGravity(x: Float, y: Float) {
    gravityX = -x / SensorManager.STANDARD_GRAVITY
    gravityY = y / SensorManager.STANDARD_GRAVITY
  }

  private fun receiveJolt(x: Float, y: Float, z: Float, timestamp: Long) {
    joltX = -x / SensorManager.STANDARD_GRAVITY
    joltY = y / SensorManager.STANDARD_GRAVITY
    val strength = sqrt(x * x + y * y + z * z) / SensorManager.STANDARD_GRAVITY
    if (strength <= SHAKE_THRESHOLD || timestamp - lastShake <= SHAKE_COOLDOWN) return
    lastShake = timestamp
    for (listener in shakeListeners.values.toList()) listener()
  }
}
