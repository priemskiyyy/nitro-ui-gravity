internal import Foundation
internal import GravityCore
internal import Network

/// One connection to another phone in a group, and the messages on it, all on the main queue. A message is its length
/// in two bytes, big-endian, then a byte for its kind and the rest, in UTF-8 but for a throw: `H` and the group's name,
/// the phone's id and its name, one to a line, sent first; `T` and a throw's bytes; or `M` and a message from the app.
/// Android sends the same, so any phone can connect to any other.
final class GroupLink {
  /// The kinds of message, by their first byte.
  private static let hello = UInt8(ascii: "H")
  private static let throwing = UInt8(ascii: "T")
  private static let messaging = UInt8(ascii: "M")

  /// The longest message read, past which the other end isn't this app.
  private static let maxLength = 1_024

  private let connection: NWConnection
  private let group: String
  private let greeting: [UInt8]
  private let onGreet: (GroupLink) -> Void
  private let onThrow: (GroupLink, [UInt8]) -> Void
  private let onMessage: (GroupLink, String) -> Void
  private let onClose: (GroupLink) -> Void
  /// The other phone's id: known from the start on a link this phone made, and from its hello on one it took.
  private(set) var phoneId: String
  /// The other phone's name, once it has said hello.
  private(set) var phoneName = ""
  /// Whether the other phone has said hello, from this group, so throws and messages go both ways.
  private(set) var hasGreeted = false
  private var isClosed = false

  /// A link over `connection` to a phone in `group`, `phoneId` if this phone made it or "" if it took it. It tells
  /// `onGreet` once the other phone has said hello, gives `onThrow` and `onMessage` what comes in after that, and tells
  /// `onClose` once it's down for good.
  init(
    connection: NWConnection,
    group: String,
    ownId: String,
    ownName: String,
    phoneId: String,
    onGreet: @escaping (GroupLink) -> Void,
    onThrow: @escaping (GroupLink, [UInt8]) -> Void,
    onMessage: @escaping (GroupLink, String) -> Void,
    onClose: @escaping (GroupLink) -> Void
  ) {
    self.connection = connection
    self.group = group
    greeting = Array("\(group)\n\(ownId)\n\(ownName)".utf8)
    self.phoneId = phoneId
    self.onGreet = onGreet
    self.onThrow = onThrow
    self.onMessage = onMessage
    self.onClose = onClose
  }

  /// The TCP options every end uses: no waiting to batch small writes, as each throw should leave at once.
  static func parameters() -> NWParameters {
    let tcp = NWProtocolTCP.Options()
    tcp.noDelay = true
    return NWParameters(tls: nil, tcp: tcp)
  }

  func start() {
    connection.stateUpdateHandler = { [weak self] state in
      self?.handle(state)
    }
    connection.start(queue: .main)
  }

  /// Sends a throw's bytes to the other phone.
  func send(throw bytes: [UInt8]) {
    send(kind: Self.throwing, body: bytes)
  }

  /// Sends a message from the app, in UTF-8, to the other phone.
  func send(message bytes: [UInt8]) {
    send(kind: Self.messaging, body: bytes)
  }

  /// Takes the connection down for good. Closing a closed link does nothing.
  func close() {
    guard !isClosed else {
      return
    }
    isClosed = true
    hasGreeted = false
    connection.stateUpdateHandler = nil
    connection.cancel()
    onClose(self)
  }

  private func handle(_ state: NWConnection.State) {
    if case .ready = state {
      send(kind: Self.hello, body: greeting)
      receiveLength()
      return
    }
    // A connection waits for a network that may come back, but the other phone is found again by Bonjour once it
    // does, so a waiting link is as good as gone.
    if case .waiting = state {
      close()
      return
    }
    if case .failed = state {
      close()
      return
    }
    if case .cancelled = state {
      close()
    }
  }

  private func send(kind: UInt8, body: [UInt8]) {
    let length = body.count + 1
    let message = [UInt8(length >> 8), UInt8(length & 0xFF), kind] + body
    connection.send(content: Data(message), completion: .contentProcessed { [weak self] error in
      if error != nil {
        self?.close()
      }
    })
  }

  private func receiveLength() {
    connection.receive(minimumIncompleteLength: 2, maximumLength: 2) { [weak self] data, _, _, error in
      guard let self else {
        return
      }
      guard error == nil, let data, data.count == 2 else {
        close()
        return
      }
      let bytes = Array(data)
      let length = Int(bytes[0]) << 8 | Int(bytes[1])
      guard (1...Self.maxLength).contains(length) else {
        close()
        return
      }
      receiveMessage(length: length)
    }
  }

  private func receiveMessage(length: Int) {
    connection.receive(minimumIncompleteLength: length, maximumLength: length) { [weak self] data, _, _, error in
      guard let self else {
        return
      }
      guard error == nil, let data, data.count == length else {
        close()
        return
      }
      read(Array(data))
      if !isClosed {
        receiveLength()
      }
    }
  }

  /// Acts on a message: a hello, a throw, or a message from the app. Nothing counts before the hello, and a kind this
  /// phone doesn't know is from a newer app, so it's skipped.
  private func read(_ message: [UInt8]) {
    guard let kind = message.first else {
      return
    }
    let body = Array(message.dropFirst())
    if kind == Self.hello {
      greet(String(decoding: body, as: UTF8.self))
      return
    }
    guard hasGreeted else {
      return
    }
    if kind == Self.throwing, body.count == Int(GRAVITY_THROW_SIZE) {
      onThrow(self, body)
      return
    }
    if kind == Self.messaging {
      onMessage(self, String(decoding: body, as: UTF8.self))
    }
  }

  /// Takes the other phone's hello, unless it's from another group, or another phone than the one this link was made
  /// to, which closes the link.
  private func greet(_ hello: String) {
    let lines = hello.split(separator: "\n", maxSplits: 2, omittingEmptySubsequences: false).map(String.init)
    guard lines.count == 3, lines[0] == group, !lines[1].isEmpty, phoneId.isEmpty || lines[1] == phoneId else {
      close()
      return
    }
    phoneId = lines[1]
    phoneName = lines[2]
    hasGreeted = true
    onGreet(self)
  }
}
