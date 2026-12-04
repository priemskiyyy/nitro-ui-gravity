import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";

type ProfileCardProps = {
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

/** The account at the top of Settings, which belongs to the one person who'd most enjoy this. */
const ProfileCard: React.FunctionComponent<ProfileCardProps> = ({
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        padding: 12,
      }}
      style={{
        background: COLORS.CARD,
        cornerRadius: 20,
        boxShadow: SOFT_SHADOW,
      }}
      gestureRecognizers={tap}
    >
      <View
        layout={{
          width: 46,
          height: 46,
          alignItems: "center",
          justifyContent: "center",
        }}
        style={{
          background: {
            type: "linear-gradient",
            colors: ["#ff7a7a", "#ff3d7f"],
            start: { x: 0, y: 0 },
            end: { x: 1, y: 1 },
          },
          cornerRadius: 23,
        }}
      >
        <Text fontSize={24}>🍎</Text>
      </View>
      <View layout={{ flex: 1, gap: 2 }}>
        <Text fontSize={17} fontWeight="bold" color={COLORS.INK}>
          Isaac Newton
        </Text>
        <Text fontSize={13} color={COLORS.INK_SOFT}>
          Apple Account, iCloud+ and gravity
        </Text>
      </View>
    </View>
  );
};

export default ProfileCard;
