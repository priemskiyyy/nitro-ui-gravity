package com.margelo.nitro.gravity

import android.os.Handler
import android.os.Looper
import java.io.BufferedInputStream
import java.io.DataInputStream
import java.io.IOException
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.Socket
import java.util.concurrent.Executors
import kotlin.concurrent.thread

/**
 * One connection to the other phone, and the messages on it. A message is its length in two bytes, big-endian, then a
 * byte for its kind and the rest: `H` and the phone's name in UTF-8, sent first, or `T` and a throw's bytes. iOS
 * sends the same, so either phone can connect to the other. Sockets are read on a thread of their own and written on
 * another, as Android keeps the network off the main thread, but everything else happens on the main thread.
 */
internal class PairLink(
  private val ownName: String,
  private val onChange: () -> Unit,
  private val onThrow: (ByteArray) -> Unit,
  private val onClose: (PairLink) -> Unit,
) {
  private val main = Handler(Looper.getMainLooper())
  private val writer = Executors.newSingleThreadExecutor()
  private var socket: Socket? = null
  private var isClosed = false

  /** Whether the connection is up, so throws can go out on it. */
  var isReady = false
    private set

  /** The other phone's name, once it has said it. */
  var partnerName = ""
    private set

  /** Connects to the other phone at `host` and `port`. */
  fun connect(host: InetAddress, port: Int) {
    writer.execute {
      val socket = Socket()
      try {
        socket.connect(InetSocketAddress(host, port), CONNECT_TIMEOUT_MILLISECONDS)
        main.post { adopt(socket) }
      } catch (error: IOException) {
        socket.closeQuietly()
        main.post { close() }
      }
    }
  }

  /** Takes a connection the other phone made. */
  fun accept(socket: Socket) {
    checkMainThread()
    adopt(socket)
  }

  /** Sends a throw's bytes to the other phone. */
  fun sendThrow(bytes: ByteArray) = send(THROWING, bytes)

  /** Takes the connection down for good. Closing a closed link does nothing. */
  fun close() {
    checkMainThread()
    if (isClosed) return
    isClosed = true
    isReady = false
    val socket = socket
    writer.execute { socket?.closeQuietly() }
    writer.shutdown()
    onClose(this)
  }

  private fun adopt(socket: Socket) {
    if (isClosed) {
      writer.execute { socket.closeQuietly() }
      return
    }
    socket.tcpNoDelay = true
    this.socket = socket
    isReady = true
    send(HELLO, ownName.toByteArray(Charsets.UTF_8))
    thread(name = "PairLink") { read(socket) }
    onChange()
  }

  /** Reads messages until the connection drops, each handed to the main thread. */
  private fun read(socket: Socket) {
    try {
      val input = DataInputStream(BufferedInputStream(socket.getInputStream()))
      while (true) {
        val length = input.readUnsignedShort()
        if (length !in 1..MAX_LENGTH) break
        val message = ByteArray(length)
        input.readFully(message)
        main.post { receive(message) }
      }
    } catch (error: IOException) {
      // The other phone went away, or the link was closed here: either way it's down.
    }
    main.post { close() }
  }

  /** Acts on a message: a name, or a throw. A kind this phone doesn't know is from a newer app, and is skipped. */
  private fun receive(message: ByteArray) {
    if (isClosed) return
    val kind = message[0]
    val body = message.copyOfRange(1, message.size)
    if (kind == HELLO) {
      partnerName = body.toString(Charsets.UTF_8)
      onChange()
      return
    }
    if (kind == THROWING && body.size == PhysicsWorld.THROW_SIZE) onThrow(body)
  }

  private fun send(kind: Byte, body: ByteArray) {
    val socket = socket ?: return
    val length = body.size + 1
    val message = byteArrayOf((length shr 8).toByte(), length.toByte(), kind) + body
    writer.execute {
      try {
        val output = socket.getOutputStream()
        output.write(message)
        output.flush()
      } catch (error: IOException) {
        main.post { close() }
      }
    }
  }

  private fun Socket.closeQuietly() {
    try {
      close()
    } catch (error: IOException) {
      // Closing a socket that's already broken can fail, and there's nothing left to do with it.
    }
  }

  private companion object {
    /** The kinds of message, by their first byte. */
    const val HELLO = 'H'.code.toByte()
    const val THROWING = 'T'.code.toByte()

    /** The longest message read, past which the other end isn't this app: a name is far shorter. */
    const val MAX_LENGTH = 1_024

    /** How long to try connecting before giving up, in milliseconds. */
    const val CONNECT_TIMEOUT_MILLISECONDS = 3_000
  }
}
