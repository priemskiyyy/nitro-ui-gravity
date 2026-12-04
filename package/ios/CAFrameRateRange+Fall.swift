internal import QuartzCore

extension CAFrameRateRange {
  /// Every refresh, up to 120 Hz on ProMotion screens, while views move.
  static let moving = CAFrameRateRange(minimum: 60, maximum: 120, preferred: 120)
  /// Enough to notice the phone tilting within a fraction of a second, while the pile rests.
  static let resting = CAFrameRateRange(minimum: 10, maximum: 30, preferred: 15)
}
