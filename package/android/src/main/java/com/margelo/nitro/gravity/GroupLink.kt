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
 * One connection to another phone in a group, and the messages on it. A message is its length in two bytes,
 * big-endian, then a byte for its kind and the rest, in UTF-8 but for a throw: `H` and the group's name, the phone's
 * id and its name, one to a line, sent first; `T` and a throw's bytes; or `M` and a message from the app. iOS sends the
 * same, so any phone can connect to any other. Sockets are read on a thread of their own and written on another, as
 * Android keeps the network off the main thread, but everything else happens on the main thread.
 */
internal class GroupLink(
  private val group: String,
  ownId: String,
  ownName: String,
  phoneId: String,
  private val onGreet: (GroupLink) -> Unit,
  private val onThrow: (GroupLink, ByteArray) -> Unit,
  private val onMessage: (GroupLink, String) -> Unit,
  private val onClose: (GroupLink) -> Unit,
) {
  private val main = Handler(Looper.getMainLooper())
  private val writer = Executors.newSingleThreadExecutor()
  private val greeting = "$group\n$ownId\n$ownName".toByteArray(Charsets.UTF_8)
  private var socket: Socket? = null
  private var isClosed = false

  /** The other phone's id: known from the start on a link this phone made, and from its hello on one it took. */
  var phoneId = phoneId
    private set

  /** The other phone's name, once it has said hello. */
  var phoneName = ""
    private set

  /** Whether the other phone has said hello, from this group, so throws and messages go both ways. */
  var hasGreeted = false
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

  /** Sends a message from the app, in UTF-8, to the other phone. */
  fun sendMessage(bytes: ByteArray) = send(MESSAGING, bytes)

  /** Takes the connection down for good. Closing a closed link does nothing. */
  fun close() {
    checkMainThread()
    if (isClosed) return
    isClosed = true
    hasGreeted = false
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
    send(HELLO, greeting)
    thread(name = "GroupLink") { read(socket) }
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

  /**
   * Acts on a message: a hello, a throw, or a message from the app. Nothing counts before the hello, and a kind this
   * phone doesn't know is from a newer app, so it's skipped.
   */
  private fun receive(message: ByteArray) {
    if (isClosed) return
    val kind = message[0]
    val body = message.copyOfRange(1, message.size)
    if (kind == HELLO) {
      greet(body.toString(Charsets.UTF_8))
      return
    }
    if (!hasGreeted) return
    if (kind == THROWING && body.size == PhysicsWorld.THROW_SIZE) {
      onThrow(this, body)
      return
    }
    if (kind == MESSAGING) onMessage(this, body.toString(Charsets.UTF_8))
  }

  /**
   * Takes the other phone's hello, unless it's from another group, or another phone than the one this link was made
   * to, which closes the link.
   */
  private fun greet(hello: String) {
    val lines = hello.split("\n", limit = 3)
    val isFromThisGroup = lines.size == 3 && lines[0] == group && lines[1].isNotEmpty()
    if (!isFromThisGroup || (phoneId.isNotEmpty() && lines[1] != phoneId)) {
      close()
      return
    }
    phoneId = lines[1]
    phoneName = lines[2]
    hasGreeted = true
    onGreet(this)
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
    const val MESSAGING = 'M'.code.toByte()

    /** The longest message read, past which the other end isn't this app. */
    const val MAX_LENGTH = 1_024

    /** How long to try connecting before giving up, in milliseconds. */
    const val CONNECT_TIMEOUT_MILLISECONDS = 3_000
  }
}
