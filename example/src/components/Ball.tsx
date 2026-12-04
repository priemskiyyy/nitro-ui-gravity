import type React from "react";
import { View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { BALL_SIZE } from "constants/PLAYGROUND";
import { useTapGesture } from "hooks/useTapGesture";

type BallProps = {
  colors: [string, string];
  left: number;
  top: number;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const SHINE = BALL_SIZE * 0.3;

// Round corners all the way, so it falls as a ball and rolls.
const Ball: React.FunctionComponent<BallProps> = ({
  colors,
  left,
  top,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        position: "absolute",
        left,
        top,
        width: BALL_SIZE,
        height: BALL_SIZE,
      }}
      style={{
        background: {
          type: "linear-gradient",
          colors,
          start: { x: 0.2, y: 0 },
          end: { x: 0.8, y: 1 },
        },
        cornerRadius: BALL_SIZE / 2,
      }}
      gestureRecognizers={tap}
    >
      <View
        layout={{
          position: "absolute",
          left: BALL_SIZE * 0.2,
          top: BALL_SIZE * 0.16,
          width: SHINE,
          height: SHINE,
        }}
        style={{ background: "#ffffffaa", cornerRadius: SHINE / 2 }}
      />
    </View>
  );
};

export default Ball;
