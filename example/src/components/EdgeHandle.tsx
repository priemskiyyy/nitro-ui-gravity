import type React from "react";
import { View } from "nitro-ui-renderer";
import type { Edge } from "nitro-ui-gravity";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";
import type { HandleState } from "types/HandleState";
import { assertUnreachable } from "utils/assertUnreachable";

type EdgeHandleProps = {
  edge: Edge;
  state: HandleState;
  /** Where the top edge's handle sits, in points from the top of the screen: below the bars. */
  top: number;
  /** Where the bottom edge's handle sits, in points from the bottom of the screen: above the home indicator. */
  bottom: number;
  onPress: () => void;
};

/** How long a handle is along its edge, how thick its bar is, and how far in from the edge a tap still finds it. */
const LENGTH = 96;
const THICKNESS = 10;
const REACH = 44;

const COLOR_OF: Record<HandleState, string> = {
  IDLE: "#1c163333",
  PICKED: COLORS.VIOLET,
  READY: COLORS.HOT_PINK,
  JOINED: COLORS.GREEN,
};

/** Where the handle of `edge` goes: in the middle of the edge, with its bar against it. */
const layoutOf = (edge: Edge, top: number, bottom: number) => {
  if (edge === "LEFT") {
    return {
      position: "absolute" as const,
      left: 0,
      top: "50%" as const,
      marginTop: -LENGTH / 2,
      width: REACH,
      height: LENGTH,
      alignItems: "flex-start" as const,
    };
  }
  if (edge === "RIGHT") {
    return {
      position: "absolute" as const,
      right: 0,
      top: "50%" as const,
      marginTop: -LENGTH / 2,
      width: REACH,
      height: LENGTH,
      alignItems: "flex-end" as const,
    };
  }
  if (edge === "TOP") {
    return {
      position: "absolute" as const,
      top,
      left: "50%" as const,
      marginLeft: -LENGTH / 2,
      width: LENGTH,
      height: REACH,
      justifyContent: "flex-start" as const,
    };
  }
  if (edge === "BOTTOM") {
    return {
      position: "absolute" as const,
      bottom,
      left: "50%" as const,
      marginLeft: -LENGTH / 2,
      width: LENGTH,
      height: REACH,
      justifyContent: "flex-end" as const,
    };
  }
  return assertUnreachable(edge);
};

/**
 * A bar in the middle of one edge of the screen, for joining that edge to the edge it touches on another phone:
 * grey with nothing on it, violet once tapped, pink when another phone's tapped edge faces it, and green once joined.
 */
const EdgeHandle: React.FunctionComponent<EdgeHandleProps> = ({
  edge,
  state,
  top,
  bottom,
  onPress,
}) => {
  const tap = useTapGesture(onPress);
  const isAcross = edge === "TOP" || edge === "BOTTOM";

  return (
    <View layout={layoutOf(edge, top, bottom)} gestureRecognizers={tap}>
      <View
        layout={{
          width: isAcross ? LENGTH : THICKNESS,
          height: isAcross ? THICKNESS : LENGTH,
        }}
        style={{ background: COLOR_OF[state], cornerRadius: THICKNESS / 2 }}
      />
    </View>
  );
};

export default EdgeHandle;
