package com.margelo.nitro.gravity

import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import com.margelo.nitro.core.Callback
import com.margelo.nitro.core.callAndForget
import com.margelo.nitro.renderer.AndroidHost
import java.io.IOException
import java.net.ServerSocket
import java.util.UUID
import kotlin.concurrent.thread

/**
 * The phones on the same Wi-Fi in a group of one name, linked to this one. It advertises itself with Android's network
 * service discovery, which speaks Bonjour, browses for the others, connects to each, and takes the connections they
 * make. Of two phones, the one with the smaller id connects, so each pair links once. Everything but the sockets
 * happens on the main thread, where falls catch what comes in.
 */
class HybridGroup(private val group: String) : HybridGroupSpec() {
  private val context = AndroidHost.activity.applicationContext
  private val nsd = context.getSystemService(NsdManager::class.java)
  private val main = Handler(Looper.getMainLooper())

  /** This phone's id, unique, so it never connects to itself. */
  internal val id = UUID.randomUUID().toString().uppercase()
  private val serviceName = "${group}_$id"
  private val ownName = Settings.Global.getString(context.contentResolver, Settings.Global.DEVICE_NAME) ?: Build.MODEL
  private var server: ServerSocket? = null
  private val links = mutableListOf<GroupLink>()
  private val changeListeners = mutableMapOf<Int, (Array<Phone>) -> Unit>()
  private val messageListeners = mutableMapOf<Int, (String, String) -> Unit>()
  private var nextListenerId = 0

  /** The phones found in the group with larger ids than this one's, which this one connects to, by service name. */
  private val partners = linkedMapOf<String, NsdServiceInfo>()

  /** Whether a partner's address is being looked up, which Android does one at a time. */
  private var isResolving = false

  /** The other phones as last reported to the listeners. */
  private var reportedPhones = listOf<Phone>()
  private var isRegistered = false
  private var isDiscovering = false
  private var isClosed = false

  /** The fall throwing through this group, which catches what the other phones throw. */
  internal var catcher: HybridFall? = null

  private val registration =
    object : NsdManager.RegistrationListener {
      override fun onServiceRegistered(info: NsdServiceInfo) {
        main.post { isRegistered = true }
      }

      override fun onRegistrationFailed(info: NsdServiceInfo, errorCode: Int) = Unit

      override fun onServiceUnregistered(info: NsdServiceInfo) = Unit

      override fun onUnregistrationFailed(info: NsdServiceInfo, errorCode: Int) = Unit
    }

  private val discovery =
    object : NsdManager.DiscoveryListener {
      override fun onDiscoveryStarted(serviceType: String) {
        main.post { isDiscovering = true }
      }

      override fun onServiceFound(info: NsdServiceInfo) {
        main.post {
          val phone = phoneIdAdvertisedAs(info.serviceName) ?: return@post
          if (phone <= id) return@post
          partners[info.serviceName] = info
          connectToNewPhones()
        }
      }

      override fun onServiceLost(info: NsdServiceInfo) {
        main.post { partners.remove(info.serviceName) }
      }

      override fun onDiscoveryStopped(serviceType: String) = Unit

      override fun onStartDiscoveryFailed(serviceType: String, errorCode: Int) = Unit

      override fun onStopDiscoveryFailed(serviceType: String, errorCode: Int) = Unit
    }

  init {
    listen()
    nsd.discoverServices(SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, discovery)
  }

  override fun getId(): String = id

  override fun getPhones(): Array<Phone> {
    checkMainThread()
    return reportedPhones.toTypedArray()
  }

  override fun addOnChangeListener(listener: Callback<(phones: Array<Phone>) -> Unit>): GroupSubscription {
    checkMainThread()
    val id = nextListenerId++
    changeListeners[id] = { phones -> listener.callAndForget(phones) }
    return GroupSubscription(
      Callback.Arity0 {
        checkMainThread()
        changeListeners -= id
      },
    )
  }

  override fun send(message: String) {
    checkMainThread()
    val bytes = message.toByteArray(Charsets.UTF_8)
    require(bytes.size <= MAX_MESSAGE_LENGTH) { "A message takes at most 1000 bytes in UTF-8." }
    for (link in links) if (link.hasGreeted) link.sendMessage(bytes)
  }

  override fun addOnMessageListener(listener: Callback<(message: String, from: String) -> Unit>): GroupSubscription {
    checkMainThread()
    val id = nextListenerId++
    messageListeners[id] = { message, from -> listener.callAndForget(message, from) }
    return GroupSubscription(
      Callback.Arity0 {
        checkMainThread()
        messageListeners -= id
      },
    )
  }

  override fun close() {
    checkMainThread()
    if (isClosed) return
    isClosed = true
    if (isRegistered) nsd.unregisterService(registration)
    if (isDiscovering) nsd.stopServiceDiscovery(discovery)
    val server = server
    thread { server?.closeQuietly() }
    for (link in links.toList()) link.close()
    report()
  }

  /** Sends a throw's bytes to the phone `phone`, and returns whether it's linked to take it. */
  internal fun sendThrow(bytes: ByteArray, phone: String): Boolean {
    val link = links.lastOrNull { it.hasGreeted && it.phoneId == phone } ?: return false
    link.sendThrow(bytes)
    return true
  }

  /** The id of the phone advertising `serviceName`, if it's in this group. A group's name has no underscore. */
  private fun phoneIdAdvertisedAs(serviceName: String): String? {
    val prefix = "${group}_"
    if (!serviceName.startsWith(prefix)) return null
    return serviceName.removePrefix(prefix)
  }

  /** Opens a socket for the other phones to connect to, says where it is, and takes each connection made to it. */
  private fun listen() {
    thread(name = "HybridGroup") {
      val server =
        try {
          ServerSocket(0)
        } catch (error: IOException) {
          // Without a socket of its own, this phone can still connect to the phones with larger ids.
          return@thread
        }
      main.post { advertise(server) }
      while (true) {
        val socket =
          try {
            server.accept()
          } catch (error: IOException) {
            break
          }
        main.post { adopt("") { it.accept(socket) } }
      }
    }
  }

  private fun advertise(server: ServerSocket) {
    if (isClosed) {
      thread { server.closeQuietly() }
      return
    }
    this.server = server
    val info = NsdServiceInfo()
    info.serviceName = serviceName
    info.serviceType = SERVICE_TYPE
    info.port = server.localPort
    nsd.registerService(info, NsdManager.PROTOCOL_DNS_SD, registration)
  }

  /** Connects to the next phone found that isn't linked or being linked yet, then to the rest, one at a time. */
  private fun connectToNewPhones() {
    if (isClosed || isResolving) return
    val partner =
      partners.values.firstOrNull { info ->
        val phone = phoneIdAdvertisedAs(info.serviceName)
        links.none { it.phoneId == phone }
      } ?: return
    val phone = phoneIdAdvertisedAs(partner.serviceName) ?: return
    isResolving = true
    // Android 14's replacement, a callback for each service, isn't there before it, and this works on every version.
    @Suppress("DEPRECATION")
    nsd.resolveService(
      partner,
      object : NsdManager.ResolveListener {
        override fun onServiceResolved(info: NsdServiceInfo) {
          main.post {
            isResolving = false
            @Suppress("DEPRECATION")
            val host = info.host
            if (host == null) {
              putLast(partner)
              retry()
              return@post
            }
            adopt(phone) { it.connect(host, info.port) }
            connectToNewPhones()
          }
        }

        override fun onResolveFailed(info: NsdServiceInfo, errorCode: Int) {
          main.post {
            isResolving = false
            putLast(partner)
            retry()
          }
        }
      },
    )
  }

  /** Moves `partner` to the end of the line, so one that can't be reached doesn't hold up the rest. */
  private fun putLast(partner: NsdServiceInfo) {
    val info = partners.remove(partner.serviceName) ?: return
    partners[partner.serviceName] = info
  }

  /** Adds a link to `phone`, or to whichever phone says hello on it if `phone` is "", and hands it to `start`. */
  private fun adopt(phone: String, start: (GroupLink) -> Unit) {
    if (isClosed) return
    val link =
      GroupLink(
        group,
        id,
        ownName,
        phone,
        onGreet = { greeted -> greet(greeted) },
        onThrow = { from, bytes -> catcher?.catchThrow(bytes, from.phoneId) },
        onMessage = { from, message -> deliver(message, from.phoneId) },
        onClose = { closed -> drop(closed) },
      )
    links.add(link)
    start(link)
  }

  /** Once a phone has said hello on `link`, drops any older link to it, which this one replaces. */
  private fun greet(link: GroupLink) {
    for (older in links.filter { it !== link && it.phoneId == link.phoneId }) older.close()
    report()
  }

  private fun deliver(message: String, phone: String) {
    for (listener in messageListeners.values.toList()) listener(message, phone)
  }

  private fun drop(link: GroupLink) {
    links.remove(link)
    report()
    retry()
  }

  /** Looks for new phones again after a moment, unless the group has been closed by then. */
  private fun retry() {
    main.postDelayed({ connectToNewPhones() }, RETRY_MILLISECONDS)
  }

  /** Tells the listeners which phones are linked, if that changed: each phone once, from its newest link. */
  private fun report() {
    val phones =
      links.asReversed().filter { it.hasGreeted }.distinctBy { it.phoneId }.map { Phone(it.phoneId, it.phoneName) }
    if (phones == reportedPhones) return
    reportedPhones = phones
    val array = phones.toTypedArray()
    for (listener in changeListeners.values.toList()) listener(array)
  }

  private fun ServerSocket.closeQuietly() {
    try {
      close()
    } catch (error: IOException) {
      // A socket that won't close has nothing more to give.
    }
  }

  companion object : HybridGroupSpec.Companion {
    /** The Bonjour service every platform advertises and browses for. */
    private const val SERVICE_TYPE = "_nitrogravity._tcp"

    /** The longest group name, which leaves room for an id in a Bonjour service name of at most 63 bytes. */
    private const val MAX_NAME_LENGTH = 20

    /** The longest message `send` takes, in bytes of UTF-8, which leaves room in a link's message for its kind. */
    private const val MAX_MESSAGE_LENGTH = 1_000

    /** How long to wait before looking again after a link drops or a lookup fails, in milliseconds. */
    private const val RETRY_MILLISECONDS = 1_000L

    /** Whether `name` can name a group: 1 to 20 letters, digits and dashes. */
    internal fun isName(name: String): Boolean =
      name.length in 1..MAX_NAME_LENGTH && name.all { it in 'a'..'z' || it in 'A'..'Z' || it in '0'..'9' || it == '-' }
  }
}
