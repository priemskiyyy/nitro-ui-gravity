import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";
import type { Placement } from "types/Placement";
import { placedLayout } from "utils/placedLayout";

type NotificationCardProps = {
  /** Where the widget goes, if the screen places it itself rather than in a row. */
  placement?: Placement;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const NotificationCard: React.FunctionComponent<NotificationCardProps> = ({
  placement,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        ...placedLayout(placement, "100%"),
        height: 72,
        padding: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      }}
      style={{
        background: COLORS.CARD,
        cornerRadius: 24,
        boxShadow: SOFT_SHADOW,
      }}
      gestureRecognizers={tap}
    >
      <View
        layout={{
          width: 44,
          height: 44,
          alignItems: "center",
          justifyContent: "center",
        }}
        style={{
          background: {
            type: "linear-gradient",
            colors: ["#ffa24d", "#ff5a1f"],
            start: { x: 0, y: 0 },
            end: { x: 1, y: 1 },
          },
          cornerRadius: 12,
        }}
      >
        <Text fontSize={24}>🦀</Text>
      </View>
      <View layout={{ flex: 1 }}>
        <View layout={{ flexDirection: "row" }}>
          <Text fontSize={15} fontWeight="bold" color={COLORS.INK}>
            Rust
          </Text>
          <Text
            fontSize={13}
            color={COLORS.INK_SOFT}
            layout={{ marginLeft: "auto" }}
          >
            now
          </Text>
        </View>
        <Text fontSize={14} color={COLORS.INK} numberOfLines={1}>
          Your views have mass now. Careful!
        </Text>
      </View>
    </View>
  );
};

export default NotificationCard;
