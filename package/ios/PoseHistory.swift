internal import GravityCore
internal import QuartzCore

/// The poses a fall's views were drawn in, frame by frame, while anything moved, to play backwards when the fall is
/// rewound. It keeps the last 20 seconds of motion: at 120 frames a second, for 40 views, about a megabyte.
final class PoseHistory {
  private static let span: CFTimeInterval = 20
  /// How much older than the span the oldest frame gets before frames are dropped, so they're dropped in batches of
  /// a second's worth instead of one a frame.
  private static let slack: CFTimeInterval = 1

  /// When each frame was drawn, in seconds of motion: time that nothing moved in isn't counted, so a rewind skips it.
  private var times: [CFTimeInterval] = []
  private var frames: [[GravityPose]] = []
  private var poseCount = 0

  /// The seconds of motion from the oldest frame kept to the newest.
  var duration: CFTimeInterval {
    guard let first = times.first, let last = times.last else {
      return 0
    }
    return last - first
  }

  var isEmpty: Bool {
    frames.isEmpty
  }

  /// Roughly the memory the frames take.
  var memorySize: Int {
    poseCount * MemoryLayout<GravityPose>.stride
  }

  /// Keeps `poses` as the frame drawn `seconds` after the last one.
  func record(_ poses: [GravityPose], after seconds: CFTimeInterval) {
    times.append((times.last ?? 0) + seconds)
    frames.append(poses)
    poseCount += poses.count
    dropOldFrames()
  }

  /// The frame `progress` of the way back from the newest, at 0, to the oldest, at 1. Each view that joined the fall
  /// after that frame was drawn gets no pose, which puts it where it joined.
  func poses(rewoundBy progress: Double) -> [GravityPose] {
    guard let last = times.last else {
      return []
    }
    let time = last - duration * progress
    // The last frame drawn at or before that time: the frames are in order, so a binary search finds it.
    var low = 0
    var high = times.count - 1
    while low < high {
      let middle = (low + high + 1) / 2
      if times[middle] <= time {
        low = middle
        continue
      }
      high = middle - 1
    }
    return frames[low]
  }

  private func dropOldFrames() {
    guard let first = times.first, let last = times.last, last - first > Self.span + Self.slack else {
      return
    }
    let count = times.prefix { last - $0 > Self.span }.count
    poseCount -= frames.prefix(count).reduce(0) { $0 + $1.count }
    times.removeFirst(count)
    frames.removeFirst(count)
  }
}
