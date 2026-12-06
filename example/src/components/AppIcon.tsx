import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";
import type { Placement } from "types/Placement";
import { placedLayout } from "utils/placedLayout";

type AppIconProps = {
  emoji: string;
  label: string;
  colors: [string, string];
  /** Where the icon goes, if the screen places it itself rather than in a row. */
  placement?: Placement;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const AppIcon: React.FunctionComponent<AppIconProps> = ({
  emoji,
  label,
  colors,
  placement,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        ...placedLayout(placement, "22%"),
        alignItems: "center",
        gap: 6,
      }}
      gestureRecognizers={tap}
    >
      <View
        layout={{
          width: 64,
          height: 64,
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
          cornerRadius: 18,
          boxShadow: SOFT_SHADOW,
        }}
      >
        <Text fontSize={30}>{emoji}</Text>
      </View>
      <Text fontSize={12} fontWeight="semibold" color={COLORS.INK}>
        {label}
      </Text>
    </View>
  );
};

export default AppIcon;
