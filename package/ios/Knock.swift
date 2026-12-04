internal import AVFoundation

/// The sound of a small wooden block set down hard, made in code so there's no sound file to bundle or license: a
/// click at the instant of contact, then three resonances that ring out, the higher ones faster.
enum Knock {
  /// The sample rate the knock is made at. The engine's mixer converts it to whatever the output runs at.
  static let sampleRate = 48_000.0
  /// How long the knock lasts, in seconds: long enough for the lowest resonance to die away even when it's played at
  /// a quarter of its pitch, which plays it four times as long.
  private static let duration = 0.3
  /// Each resonance's frequency, in hertz, how long it takes to fade to about a third, in seconds, and how loud it
  /// starts. The frequencies aren't multiples of each other, which is what makes a knock sound like wood rather than
  /// a note.
  private static let resonances: [(frequency: Double, fade: Double, loudness: Double)] = [
    (frequency: 420, fade: 0.06, loudness: 1),
    (frequency: 1_050, fade: 0.03, loudness: 0.5),
    (frequency: 2_380, fade: 0.012, loudness: 0.3),
  ]
  /// How long the click takes to fade to about a third, in seconds, and how loud it starts.
  private static let clickFade = 0.000_8
  private static let clickLoudness = 0.6
  /// The loudest sample, just short of full scale, so knocks played together through the mixer rarely clip.
  private static let peak: Float = 0.9

  /// The knock as one channel of samples, or nil if the system can't make the buffer.
  static func makeBuffer() -> AVAudioPCMBuffer? {
    let frameCount = AVAudioFrameCount(duration * sampleRate)
    guard
      let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1),
      let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frameCount),
      let samples = buffer.floatChannelData?[0]
    else {
      return nil
    }
    buffer.frameLength = frameCount
    var loudest: Float = 0
    for index in 0..<Int(frameCount) {
      let time = Double(index) / sampleRate
      let ringing = resonances.reduce(0) { sum, resonance in
        sum + resonance.loudness * exp(-time / resonance.fade) * sin(2 * .pi * resonance.frequency * time)
      }
      let click = clickLoudness * exp(-time / clickFade) * Double.random(in: -1...1)
      let sample = Float(ringing + click)
      samples[index] = sample
      loudest = max(loudest, abs(sample))
    }
    let gain = peak / loudest
    for index in 0..<Int(frameCount) {
      samples[index] *= gain
    }
    return buffer
  }
}
