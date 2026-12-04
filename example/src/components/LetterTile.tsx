import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";
import type { Letter } from "types/Letter";

type LetterTileProps = Letter & {
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

// Tilted with a style, so the fall turns it on top of its own tilt, and it comes back tilted.
const LetterTile: React.FunctionComponent<LetterTileProps> = ({
  letter,
  colors,
  tilt,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        width: 47,
        height: 58,
        alignItems: "center",
        justifyContent: "center",
      }}
      style={{
        background: {
          type: "linear-gradient",
          colors,
          start: { x: 0, y: 0 },
          end: { x: 1, y: 1 },
        },
        cornerRadius: 15,
        boxShadow: SOFT_SHADOW,
        rotate: tilt,
      }}
      gestureRecognizers={tap}
    >
      <Text fontSize={34} fontWeight="bold" color={COLORS.WHITE}>
        {letter}
      </Text>
    </View>
  );
};

export default LetterTile;
