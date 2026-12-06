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
 * A link to another phone running this app on the same Wi-Fi. It advertises itself with Android's network service
 * discovery, which speaks Bonjour, browses for the other phone, connects to it, and takes the connection the other
 * phone makes. Both phones may connect at once, and then two links carry throws until one drops. Everything but the
 * sockets happens on the main thread, where falls catch what comes in.
 */
class HybridPair : HybridPairSpec() {
  private val context = AndroidHost.activity.applicationContext
  private val nsd = context.getSystemService(NsdManager::class.java)
  private val main = Handler(Looper.getMainLooper())

  /** This pair's own service name, unique, so it never connects to itself. */
  private val serviceName = UUID.randomUUID().toString()
  private val ownName = Settings.Global.getString(context.contentResolver, Settings.Global.DEVICE_NAME) ?: Build.MODEL
  private var server: ServerSocket? = null
  private val links = mutableListOf<PairLink>()
  private val changeListeners = mutableMapOf<Int, (String) -> Unit>()
  private var nextListenerId = 0

  /** The other phones found and not tried yet, by service name. */
  private val partners = mutableMapOf<String, NsdServiceInfo>()

  /** Whether a partner's address is being looked up, which Android does one at a time. */
  private var isResolving = false

  /** The other phone's name as last reported to the listeners. */
  private var reportedName = ""
  private var isRegistered = false
  private var isDiscovering = false
  private var isClosed = false

  /** The fall throwing through this pair, which catches what the other phone throws. */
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
          if (info.serviceName == serviceName) return@post
          partners[info.serviceName] = info
          connectIfAlone()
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

  override fun getPartnerName(): String {
    checkMainThread()
    return reportedName
  }

  override fun addOnChangeListener(listener: Callback<(partnerName: String) -> Unit>): PairSubscription {
    checkMainThread()
    val id = nextListenerId++
    changeListeners[id] = { name -> listener.callAndForget(name) }
    return PairSubscription(
      Callback.Arity0 {
        checkMainThread()
        changeListeners -= id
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

  /** Sends a throw's bytes to the other phone, and returns whether one is linked to take it. */
  internal fun send(bytes: ByteArray): Boolean {
    val link = links.lastOrNull { it.isReady } ?: return false
    link.sendThrow(bytes)
    return true
  }

  /** Opens a socket for the other phone to connect to, says where it is, and takes each connection made to it. */
  private fun listen() {
    thread(name = "HybridPair") {
      val server =
        try {
          ServerSocket(0)
        } catch (error: IOException) {
          // Without a socket of its own, this phone can still connect to the other.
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
        main.post { adopt { it.accept(socket) } }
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

  /** Connects to the other phone once it's been found, unless a link to it is up or on its way. */
  private fun connectIfAlone() {
    if (isClosed || links.isNotEmpty() || isResolving) return
    val partner = partners.values.firstOrNull() ?: return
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
              retry()
              return@post
            }
            adopt { it.connect(host, info.port) }
          }
        }

        override fun onResolveFailed(info: NsdServiceInfo, errorCode: Int) {
          main.post {
            isResolving = false
            retry()
          }
        }
      },
    )
  }

  /** Adds a link, and hands it to `start` to connect it or take a connection on it. */
  private fun adopt(start: (PairLink) -> Unit) {
    if (isClosed) return
    val link =
      PairLink(
        ownName,
        onChange = { report() },
        onThrow = { bytes -> catcher?.catchThrow(bytes) },
        onClose = { closed -> drop(closed) },
      )
    links.add(link)
    start(link)
  }

  private fun drop(link: PairLink) {
    links.remove(link)
    report()
    retry()
  }

  /** Looks for the other phone again after a moment, unless the pair has been closed by then. */
  private fun retry() {
    main.postDelayed({ connectIfAlone() }, RETRY_MILLISECONDS)
  }

  /** Tells the listeners the other phone's name, from the newest link it has said it on, or "", if it changed. */
  private fun report() {
    val name = links.lastOrNull { it.isReady && it.partnerName.isNotEmpty() }?.partnerName ?: ""
    if (name == reportedName) return
    reportedName = name
    for (listener in changeListeners.values.toList()) listener(name)
  }

  private fun ServerSocket.closeQuietly() {
    try {
      close()
    } catch (error: IOException) {
      // A socket that won't close has nothing more to give.
    }
  }

  companion object : HybridPairSpec.Companion {
    /** The Bonjour service both platforms advertise and browse for. */
    private const val SERVICE_TYPE = "_nitrogravity._tcp"

    /** How long to wait before looking again after a link drops or a lookup fails, in milliseconds. */
    private const val RETRY_MILLISECONDS = 1_000L
  }
}
