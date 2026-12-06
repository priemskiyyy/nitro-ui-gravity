internal import Foundation
internal import Network
internal import NitroModules
internal import UIKit

/// The phones on the same Wi-Fi in a group of one name, linked to this one. It advertises itself with Bonjour, browses
/// for the others, connects to each, and takes the connections they make, all on the main queue, where falls catch
/// what comes in. Of two phones, the one with the smaller id connects, so each pair links once.
final class HybridGroup: HybridGroupSpec {
  /// The Bonjour service every platform advertises and browses for.
  static let serviceType = "_nitrogravity._tcp"

  /// The longest group name, which leaves room for an id in a Bonjour service name of at most 63 bytes.
  private static let maxNameLength = 20

  /// The longest message `send` takes, in bytes of UTF-8, which leaves room in a link's message for its kind.
  private static let maxMessageLength = 1_000

  /// How long to wait before looking again after a link drops or the network fails, in seconds.
  private static let retryDelay: TimeInterval = 1

  /// This phone's id, unique, so it never connects to itself.
  let id = UUID().uuidString
  private let group: String
  private let ownName = UIDevice.current.name
  private var listener: NWListener?
  private var browser: NWBrowser?
  private var links: [GroupLink] = []
  private var changeListeners: [UUID: ([Phone]) -> Void] = [:]
  private var messageListeners: [UUID: (String, String) -> Void] = [:]
  /// The other phones as last reported to the listeners.
  private var reportedPhones: [Phone] = []
  private var isClosed = false
  /// The fall throwing through this group, which catches what the other phones throw.
  weak var catcher: HybridFall?

  /// The group named `group`, which `isName` has checked.
  init(group: String) throws {
    self.group = group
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

  /// Whether `name` can name a group: 1 to `maxNameLength` letters, digits and dashes.
  static func isName(_ name: String) -> Bool {
    (1...maxNameLength).contains(name.count)
      && name.allSatisfy { $0.isASCII && ($0.isLetter || $0.isNumber || $0 == "-") }
  }

  func getId() throws -> String {
    id
  }

  func getPhones() throws -> [Phone] {
    dispatchPrecondition(condition: .onQueue(.main))
    return reportedPhones
  }

  func addOnChangeListener(listener: any Callback<([Phone]), Void>) throws -> GroupSubscription {
    dispatchPrecondition(condition: .onQueue(.main))
    let id = UUID()
    changeListeners[id] = { phones in listener(phones) }
    return GroupSubscription(remove: .native { [weak self] in
      dispatchPrecondition(condition: .onQueue(.main))
      self?.changeListeners[id] = nil
    })
  }

  func send(message: String) throws {
    dispatchPrecondition(condition: .onQueue(.main))
    let bytes = Array(message.utf8)
    guard bytes.count <= Self.maxMessageLength else {
      throw RuntimeError("A message takes at most 1000 bytes in UTF-8.")
    }
    for link in links where link.hasGreeted {
      link.send(message: bytes)
    }
  }

  func addOnMessageListener(listener: any Callback<(String, String), Void>) throws -> GroupSubscription {
    dispatchPrecondition(condition: .onQueue(.main))
    let id = UUID()
    messageListeners[id] = { message, from in listener(message, from) }
    return GroupSubscription(remove: .native { [weak self] in
      dispatchPrecondition(condition: .onQueue(.main))
      self?.messageListeners[id] = nil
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

  /// Sends a throw's bytes to the phone `phone`, and returns whether it's linked to take it.
  func send(throw bytes: [UInt8], to phone: String) -> Bool {
    guard let link = links.last(where: { $0.hasGreeted && $0.phoneId == phone }) else {
      return false
    }
    link.send(throw: bytes)
    return true
  }

  /// The service name this phone advertises: the group's name and its id.
  private var serviceName: String {
    "\(group)_\(id)"
  }

  /// The id of the phone advertising `serviceName`, if it's in this group. A group's name has no underscore, so the
  /// first one ends it.
  private func phoneId(advertisedAs serviceName: String) -> String? {
    let prefix = "\(group)_"
    guard serviceName.hasPrefix(prefix) else {
      return nil
    }
    return String(serviceName.dropFirst(prefix.count))
  }

  private func listen() {
    guard !isClosed, let listener = try? NWListener(using: GroupLink.parameters()) else {
      return
    }
    listener.service = NWListener.Service(name: serviceName, type: Self.serviceType)
    listener.newConnectionHandler = { [weak self] connection in
      self?.adopt(connection, phone: "")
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
    let browser = NWBrowser(for: .bonjour(type: Self.serviceType, domain: nil), using: GroupLink.parameters())
    browser.browseResultsChangedHandler = { [weak self] _, _ in
      self?.connectToNewPhones()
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

  /// Connects to each phone found in the group with a larger id than this one's that isn't linked or being linked yet.
  /// The phones with smaller ids connect to this one.
  private func connectToNewPhones() {
    guard !isClosed, let browser else {
      return
    }
    for result in browser.browseResults {
      guard case let .service(name, _, _, _) = result.endpoint,
        let phone = phoneId(advertisedAs: name),
        phone > id,
        !links.contains(where: { $0.phoneId == phone })
      else {
        continue
      }
      adopt(NWConnection(to: result.endpoint, using: GroupLink.parameters()), phone: phone)
    }
  }

  /// Adds a link over `connection` to `phone`, or to whichever phone says hello on it if `phone` is "".
  private func adopt(_ connection: NWConnection, phone: String) {
    guard !isClosed else {
      connection.cancel()
      return
    }
    let link = GroupLink(
      connection: connection,
      group: group,
      ownId: id,
      ownName: ownName,
      phoneId: phone,
      onGreet: { [weak self] link in self?.greet(link) },
      onThrow: { [weak self] link, bytes in self?.catcher?.catchThrow(bytes, from: link.phoneId) },
      onMessage: { [weak self] link, message in self?.deliver(message, from: link.phoneId) },
      onClose: { [weak self] link in self?.drop(link) }
    )
    links.append(link)
    link.start()
  }

  /// Once a phone has said hello on `link`, drops any older link to it, which this one replaces.
  private func greet(_ link: GroupLink) {
    let older = links.filter { $0 !== link && $0.phoneId == link.phoneId }
    for each in older {
      each.close()
    }
    report()
  }

  private func deliver(_ message: String, from phone: String) {
    for listener in messageListeners.values {
      listener(message, phone)
    }
  }

  private func drop(_ link: GroupLink) {
    links.removeAll { $0 === link }
    report()
    retry { $0.connectToNewPhones() }
  }

  /// Runs `attempt` after a moment, unless the group has been closed or let go by then.
  private func retry(_ attempt: @escaping (HybridGroup) -> Void) {
    DispatchQueue.main.asyncAfter(deadline: .now() + Self.retryDelay) { [weak self] in
      guard let self, !isClosed else {
        return
      }
      attempt(self)
    }
  }

  /// Tells the listeners which phones are linked, if that changed: each phone once, from its newest link.
  private func report() {
    var seen = Set<String>()
    var phones: [Phone] = []
    for link in links.reversed() where link.hasGreeted && seen.insert(link.phoneId).inserted {
      phones.append(Phone(id: link.phoneId, name: link.phoneName))
    }
    let key = { (phones: [Phone]) in phones.map { "\($0.id)\n\($0.name)" } }
    guard key(phones) != key(reportedPhones) else {
      return
    }
    reportedPhones = phones
    for listener in changeListeners.values {
      listener(phones)
    }
  }
}
