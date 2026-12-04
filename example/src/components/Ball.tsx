import type React from "react";
import { View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { useTapGesture } from "hooks/useTapGesture";
import type { Position } from "types/Position";

type BallProps = {
  size: number;
  colors: [string, string];
  position: Position;
  ref: React.Ref<ViewRef>;
  /** What tapping the ball does. Without it, a tap does nothing. */
  onPress?: (view: NativeView) => void;
};

// Round corners all the way, so it falls as a ball and rolls.
const Ball: React.FunctionComponent<BallProps> = ({
  size,
  colors,
  position,
  ref,
  onPress,
}) => {
  const tap = useTapGesture((view) => {
    onPress?.(view);
  });
  const shine = size * 0.3;

  return (
    <View
      ref={ref}
      layout={{ position: "absolute", ...position, width: size, height: size }}
      style={{
        background: {
          type: "linear-gradient",
          colors,
          start: { x: 0.2, y: 0 },
          end: { x: 0.8, y: 1 },
        },
        cornerRadius: size / 2,
      }}
      gestureRecognizers={onPress === undefined ? [] : tap}
    >
      <View
        layout={{
          position: "absolute",
          left: size * 0.2,
          top: size * 0.16,
          width: shine,
          height: shine,
        }}
        style={{ background: "#ffffffaa", cornerRadius: shine / 2 }}
      />
    </View>
  );
};

export default Ball;
