import type React from "react";
import { useEffect, useState } from "react";
import type { Fall } from "nitro-ui-gravity";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";

type FrameRateChipProps = {
  /** The fall under way, whose frame rate it shows, or null when there's none. */
  fall: Fall | null;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

/** How often the chip reads the rate, in milliseconds: often enough to see it change, rarely enough to cost nothing. */
const READ_INTERVAL = 250;

/** Below this many frames a second, the pile is resting. */
const RESTING_RATE = 50;

const labelFor = (rate: number) => {
  if (rate === 0) {
    return "💤 0 fps";
  }
  return `${rate < RESTING_RATE ? "💤" : "🟢"} ${String(rate)} fps`;
};

// The rate the fall is drawn at, live, so it falls too: the screen's refresh rate while things move, about 15 once
// the pile rests, and nothing before the drop, since nothing runs.
const FrameRateChip: React.FunctionComponent<FrameRateChipProps> = ({
  fall,
  ref,
  onPress,
}) => {
  const [rate, setRate] = useState(0);
  const tap = useTapGesture(onPress);

  useEffect(() => {
    if (fall === null) {
      setRate(0);
      return undefined;
    }
    const interval = setInterval(() => {
      setRate(Math.round(fall.getFrameRate()));
    }, READ_INTERVAL);
    return () => {
      clearInterval(interval);
    };
  }, [fall]);

  // A fixed width, so the body that falls in its place keeps fitting it as the number changes.
  return (
    <View
      ref={ref}
      layout={{
        width: 104,
        height: 34,
        alignItems: "center",
        justifyContent: "center",
      }}
      style={{ background: COLORS.CARD, cornerRadius: 17 }}
      gestureRecognizers={tap}
    >
      <Text fontSize={14} fontWeight="semibold" color={COLORS.INK}>
        {labelFor(rate)}
      </Text>
    </View>
  );
};

export default FrameRateChip;
