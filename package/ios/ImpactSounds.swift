internal import AVFoundation
internal import CoreGraphics
internal import QuartzCore

/// Knocks when views land hard: louder for harder landings, lower for bigger views, and lower still in slow motion,
/// as a slowed recording would sound. One audio engine serves every fall, running only while one has its sound on.
final class ImpactSounds {
  static let shared = ImpactSounds()

  /// How many knocks can ring at once. A pile landing knocks many times in a moment, and each new knock cuts off the
  /// oldest.
  private static let voiceCount = 8
  /// The impact, in points per second, that knocks at full volume, as it taps at full strength.
  private static let fullStrength: Float = 1_500
  /// The least time between knocks, in seconds. Closer together, they'd smear into a rattle.
  private static let interval: CFTimeInterval = 0.03
  /// The size of view, as its diagonal in points, that knocks at the knock's own pitch. A view twice as big knocks
  /// about a third lower, as a bigger block would.
  private static let referenceDiagonal: CGFloat = 100
  /// How far pitch goes either way, as a share of the knock's own. Varispeed plays from a quarter to four times.
  private static let pitches: ClosedRange<Float> = 0.55...1.8

  private var engine: AVAudioEngine?
  private var voices: [(player: AVAudioPlayerNode, varispeed: AVAudioUnitVarispeed)] = []
  private var knock: AVAudioPCMBuffer?
  private var users = 0
  private var nextVoice = 0
  private var lastKnock: CFTimeInterval = -.infinity

  private init() {}

  /// Starts the engine for a new user, unless it's running already. Each call needs a `removeUser()`.
  func addUser() {
    users += 1
    guard users == 1 else {
      return
    }
    if engine == nil {
      build()
    }
    mixWithOtherAudio()
    start()
  }

  /// Pauses the engine once its last user is done. It keeps its voices, so starting again is quick.
  func removeUser() {
    precondition(users > 0, "more users removed than added")
    users -= 1
    if users == 0 {
      engine?.pause()
    }
  }

  /// Knocks for an impact of `impact` points per second on a view of `size`, at `volume`, from 0 to 1, while time
  /// passes at `timeScale` of real time. Too soon after the last knock, it stays quiet.
  func play(impact: Float, size: CGSize, volume: Float, timeScale: Float) {
    let now = CACurrentMediaTime()
    guard users > 0, impact > 0, now - lastKnock >= Self.interval, let knock, start() else {
      return
    }
    lastKnock = now
    let voice = voices[nextVoice]
    nextVoice = (nextVoice + 1) % voices.count
    // Loudness grows faster than the impact, so soft landings tick and hard ones thud.
    let strength = min(1, impact / Self.fullStrength)
    voice.player.volume = volume * pow(strength, 1.5)
    let diagonal = max(1, hypot(size.width, size.height))
    let pitch = Float(sqrt(Self.referenceDiagonal / diagonal))
    voice.varispeed.rate = min(max(pitch, Self.pitches.lowerBound), Self.pitches.upperBound) * timeScale.squareRoot()
    voice.player.scheduleBuffer(knock, at: nil, options: .interrupts)
    if !voice.player.isPlaying {
      voice.player.play()
    }
  }

  /// Makes the knock and wires up the voices: each a player through a varispeed, which sets its pitch, into the
  /// mixer.
  private func build() {
    guard let knock = Knock.makeBuffer() else {
      return
    }
    let engine = AVAudioEngine()
    for _ in 0..<Self.voiceCount {
      let player = AVAudioPlayerNode()
      let varispeed = AVAudioUnitVarispeed()
      engine.attach(player)
      engine.attach(varispeed)
      engine.connect(player, to: varispeed, format: knock.format)
      engine.connect(varispeed, to: engine.mainMixerNode, format: knock.format)
      voices.append((player: player, varispeed: varispeed))
    }
    engine.prepare()
    self.engine = engine
    self.knock = knock
  }

  /// Starts the engine if it isn't running, as a call or a change of headphones stops it, and returns whether it
  /// runs. Without sound, as with no audio output, falls go on silently.
  @discardableResult
  private func start() -> Bool {
    guard let engine else {
      return false
    }
    if engine.isRunning {
      return true
    }
    do {
      try engine.start()
      return true
    } catch {
      return false
    }
  }

  /// Until an app sets its audio session, iOS's default stops other apps' audio when this one plays. A knock
  /// shouldn't stop someone's music, so a session still on the default mixes in instead, and stays quiet with the
  /// phone on silent. An app that chose a category keeps it.
  private func mixWithOtherAudio() {
    let session = AVAudioSession.sharedInstance()
    guard session.category == .soloAmbient else {
      return
    }
    // If it fails, knocks play as the default session would.
    try? session.setCategory(.ambient)
  }
}
