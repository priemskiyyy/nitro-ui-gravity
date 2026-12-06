import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";
import type { Letter } from "types/Letter";

/** A tile's width for its height: 47 by 58, as tall as a letter at 34 points with room around it. */
const TILE_ASPECT_RATIO = 47 / 58;

type LetterTileProps = Letter & {
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

// Tilted with a style, so the fall turns it on top of its own tilt, and it comes back tilted.
//
// Its width is a share of the row's, so the whole word fits on one line on narrow phones too: seven tiles and their
// gaps fit from 360 points across, a common Android width, and are 46 wide on a 402-point iPhone.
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
        width: "12.5%",
        aspectRatio: TILE_ASPECT_RATIO,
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
