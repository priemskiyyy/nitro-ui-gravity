import type React from "react";
import { View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { LINK_LENGTH, LINK_THICKNESS } from "constants/WRECKING_BALL";
import { useTapGesture } from "hooks/useTapGesture";
import type { Position } from "types/Position";

type ChainLinkProps = {
  position: Position;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

/** A ring of iron with round ends, so it falls as a capsule. */
const ChainLink: React.FunctionComponent<ChainLinkProps> = ({
  position,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        position: "absolute",
        ...position,
        width: LINK_LENGTH,
        height: LINK_THICKNESS,
        borderWidth: 3,
      }}
      style={{
        borderColor: COLORS.STEEL,
        cornerRadius: LINK_THICKNESS / 2,
      }}
      gestureRecognizers={tap}
    />
  );
};

export default ChainLink;
