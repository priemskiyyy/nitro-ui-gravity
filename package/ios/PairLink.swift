internal import Foundation
internal import GravityCore
internal import Network

/// One connection to the other phone, and the messages on it, all on the main queue. A message is its length in two
/// bytes, big-endian, then a byte for its kind and the rest: `H` and the phone's name in UTF-8, sent first, or `T` and
/// a throw's bytes. Android sends the same, so either phone can connect to the other.
final class PairLink {
  /// The kinds of message, by their first byte.
  private static let hello = UInt8(ascii: "H")
  private static let throwing = UInt8(ascii: "T")

  /// The longest message read, past which the other end isn't this app: a name is far shorter.
  private static let maxLength = 1_024

  private let connection: NWConnection
  private let ownName: String
  private let onChange: () -> Void
  private let onThrow: ([UInt8]) -> Void
  private let onClose: (PairLink) -> Void
  /// Whether the connection is up, so throws can go out on it.
  private(set) var isReady = false
  /// The other phone's name, once it has said it.
  private(set) var partnerName = ""
  private var isClosed = false

  /// A link over `connection`, which tells `onChange` when it's up or the other phone has said its name, gives
  /// `onThrow` each throw that comes in, and tells `onClose` once it's down for good.
  init(
    connection: NWConnection,
    ownName: String,
    onChange: @escaping () -> Void,
    onThrow: @escaping ([UInt8]) -> Void,
    onClose: @escaping (PairLink) -> Void
  ) {
    self.connection = connection
    self.ownName = ownName
    self.onChange = onChange
    self.onThrow = onThrow
    self.onClose = onClose
  }

  /// The TCP options both ends use: no waiting to batch small writes, as each throw should leave at once.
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

  /// Takes the connection down for good. Closing a closed link does nothing.
  func close() {
    guard !isClosed else {
      return
    }
    isClosed = true
    isReady = false
    connection.stateUpdateHandler = nil
    connection.cancel()
    onClose(self)
  }

  private func handle(_ state: NWConnection.State) {
    if case .ready = state {
      isReady = true
      send(kind: Self.hello, body: Array(ownName.utf8))
      receiveLength()
      onChange()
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
      receiveLength()
    }
  }

  /// Acts on a message: a name, or a throw. A kind this phone doesn't know is from a newer app, and is skipped.
  private func read(_ message: [UInt8]) {
    guard let kind = message.first else {
      return
    }
    let body = Array(message.dropFirst())
    if kind == Self.hello {
      partnerName = String(decoding: body, as: UTF8.self)
      onChange()
      return
    }
    if kind == Self.throwing, body.count == Int(GRAVITY_THROW_SIZE) {
      onThrow(body)
    }
  }
}
