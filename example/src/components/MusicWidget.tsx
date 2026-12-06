import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";
import type { Placement } from "types/Placement";
import { placedLayout } from "utils/placedLayout";

type MusicWidgetProps = {
  /** Where the widget goes, if the screen places it itself rather than in a row. */
  placement?: Placement;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const MusicWidget: React.FunctionComponent<MusicWidgetProps> = ({
  placement,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        ...placedLayout(placement, "48%"),
        height: 150,
        padding: 14,
        justifyContent: "space-between",
      }}
      style={{
        background: COLORS.CARD,
        cornerRadius: 26,
        boxShadow: SOFT_SHADOW,
      }}
      gestureRecognizers={tap}
    >
      <View layout={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View
          layout={{
            width: 52,
            height: 52,
            alignItems: "center",
            justifyContent: "center",
          }}
          style={{
            background: {
              type: "linear-gradient",
              colors: ["#ff8fb1", "#ffd36e"],
              start: { x: 0, y: 0 },
              end: { x: 1, y: 1 },
            },
            cornerRadius: 14,
          }}
        >
          <Text fontSize={26}>🎸</Text>
        </View>
        <View
          layout={{
            width: 36,
            height: 36,
            marginLeft: "auto",
            alignItems: "center",
            justifyContent: "center",
          }}
          style={{ background: COLORS.INK, cornerRadius: 18 }}
        >
          <Text fontSize={14} color={COLORS.WHITE}>
            ▶︎
          </Text>
        </View>
      </View>
      <View>
        <Text
          fontSize={15}
          fontWeight="bold"
          color={COLORS.INK}
          numberOfLines={1}
        >
          Terminal Velocity
        </Text>
        <Text fontSize={13} color={COLORS.INK_SOFT} numberOfLines={1}>
          The Rigid Bodies
        </Text>
      </View>
      <View
        layout={{ height: 4 }}
        style={{ background: COLORS.TRACK, cornerRadius: 2 }}
      >
        <View
          layout={{ width: "62%", height: 4 }}
          style={{ background: COLORS.HOT_PINK, cornerRadius: 2 }}
        />
      </View>
    </View>
  );
};

export default MusicWidget;
