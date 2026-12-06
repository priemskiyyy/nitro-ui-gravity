internal import Foundation
internal import Network
internal import NitroModules
internal import UIKit

/// A link to another phone running this app on the same Wi-Fi. It advertises itself with Bonjour, browses for the
/// other phone, connects to it, and takes the connection the other phone makes, all on the main queue, where falls
/// catch what comes in. Both phones may connect at once, and then two links carry throws until one drops.
final class HybridPair: HybridPairSpec {
  /// The Bonjour service both platforms advertise and browse for.
  static let serviceType = "_nitrogravity._tcp"

  /// How long to wait before looking again after a link drops or the network fails, in seconds.
  private static let retryDelay: TimeInterval = 1

  /// This pair's own service name, unique, so it never connects to itself.
  private let serviceName = UUID().uuidString
  private let ownName = UIDevice.current.name
  private var listener: NWListener?
  private var browser: NWBrowser?
  private var links: [PairLink] = []
  private var changeListeners: [UUID: (String) -> Void] = [:]
  /// The other phone's name as last reported to the listeners.
  private var reportedName = ""
  private var isClosed = false
  /// The fall throwing through this pair, which catches what the other phone throws.
  weak var catcher: HybridFall?

  override init() throws {
    try super.init()
    listen()
    browse()
  }

  deinit {
    listener?.cancel()
    browser?.cancel()
    for link in links {
      link.close()
    }
  }

  func getPartnerName() throws -> String {
    dispatchPrecondition(condition: .onQueue(.main))
    return reportedName
  }

  func addOnChangeListener(listener: any Callback<(String), Void>) throws -> PairSubscription {
    dispatchPrecondition(condition: .onQueue(.main))
    let id = UUID()
    changeListeners[id] = { name in listener(name) }
    return PairSubscription(remove: .native { [weak self] in
      dispatchPrecondition(condition: .onQueue(.main))
      self?.changeListeners[id] = nil
    })
  }

  func close() throws {
    dispatchPrecondition(condition: .onQueue(.main))
    isClosed = true
    listener?.cancel()
    listener = nil
    browser?.cancel()
    browser = nil
    for link in links {
      link.close()
    }
    report()
  }

  /// Sends a throw's bytes to the other phone, and returns whether one is linked to take it.
  func send(throw bytes: [UInt8]) -> Bool {
    guard let link = links.last(where: { $0.isReady }) else {
      return false
    }
    link.send(throw: bytes)
    return true
  }

  private func listen() {
    guard !isClosed, let listener = try? NWListener(using: PairLink.parameters()) else {
      return
    }
    listener.service = NWListener.Service(name: serviceName, type: Self.serviceType)
    listener.newConnectionHandler = { [weak self] connection in
      self?.adopt(connection)
    }
    listener.stateUpdateHandler = { [weak self] state in
      if case .failed = state {
        self?.listener?.cancel()
        self?.listener = nil
        self?.retry { $0.listen() }
      }
    }
    listener.start(queue: .main)
    self.listener = listener
  }

  private func browse() {
    guard !isClosed else {
      return
    }
    let browser = NWBrowser(for: .bonjour(type: Self.serviceType, domain: nil), using: PairLink.parameters())
    browser.browseResultsChangedHandler = { [weak self] _, _ in
      self?.connectIfAlone()
    }
    browser.stateUpdateHandler = { [weak self] state in
      if case .failed = state {
        self?.browser?.cancel()
        self?.browser = nil
        self?.retry { $0.browse() }
      }
    }
    browser.start(queue: .main)
    self.browser = browser
  }

  /// Connects to the other phone once it's been found, unless a link to it is up or on its way.
  private func connectIfAlone() {
    guard !isClosed, links.isEmpty, let browser else {
      return
    }
    let partner = browser.browseResults.first { result in
      guard case let .service(name, _, _, _) = result.endpoint else {
        return false
      }
      return name != serviceName
    }
    guard let partner else {
      return
    }
    adopt(NWConnection(to: partner.endpoint, using: PairLink.parameters()))
  }

  private func adopt(_ connection: NWConnection) {
    guard !isClosed else {
      connection.cancel()
      return
    }
    let link = PairLink(
      connection: connection,
      ownName: ownName,
      onChange: { [weak self] in self?.report() },
      onThrow: { [weak self] bytes in self?.catcher?.catchThrow(bytes) },
      onClose: { [weak self] link in self?.drop(link) }
    )
    links.append(link)
    link.start()
  }

  private func drop(_ link: PairLink) {
    links.removeAll { $0 === link }
    report()
    retry { $0.connectIfAlone() }
  }

  /// Runs `attempt` after a moment, unless the pair has been closed or let go by then.
  private func retry(_ attempt: @escaping (HybridPair) -> Void) {
    DispatchQueue.main.asyncAfter(deadline: .now() + Self.retryDelay) { [weak self] in
      guard let self, !isClosed else {
        return
      }
      attempt(self)
    }
  }

  /// Tells the listeners the other phone's name, from the newest link it has said it on, or "", if it changed.
  private func report() {
    let name = links.last { $0.isReady && !$0.partnerName.isEmpty }?.partnerName ?? ""
    guard name != reportedName else {
      return
    }
    reportedName = name
    for listener in changeListeners.values {
      listener(name)
    }
  }
}
