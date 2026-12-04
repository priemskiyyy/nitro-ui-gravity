import type React from "react";
import { View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { BIN_WALL_HEIGHT, WALL_WIDTH } from "constants/BOARD";
import { useTapGesture } from "hooks/useTapGesture";

type BoardWallProps = {
  left: number;
  /** Where a rail starts, in points from the top of the screen. Without it, the wall is a bin's, and short. */
  top?: number;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

/** A wall of the board, standing on the floor and pinned at both ends, so it holds still as the balls pile up. */
const BoardWall: React.FunctionComponent<BoardWallProps> = ({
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
        bottom: 0,
        width: WALL_WIDTH,
        ...(top === undefined ? { height: BIN_WALL_HEIGHT } : { top }),
      }}
      style={{ background: COLORS.INK_SOFT, cornerRadius: WALL_WIDTH / 2 }}
      gestureRecognizers={tap}
    />
  );
};

export default BoardWall;
