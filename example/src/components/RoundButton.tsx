import type React from "react";
import { Text, View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";

type RoundButtonProps = {
  /** What the button shows: an emoji, or an emoji and a word. */
  label: string;
  /** Whether what the button turns on is on, which darkens it. */
  isActive?: boolean;
  onPress: () => void;
};

const SIZE = 48;

const RoundButton: React.FunctionComponent<RoundButtonProps> = ({
  label,
  isActive = false,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      layout={{
        minWidth: SIZE,
        height: SIZE,
        paddingHorizontal: 10,
        alignItems: "center",
        justifyContent: "center",
      }}
      style={{
        background: isActive ? COLORS.INK : COLORS.CARD,
        cornerRadius: SIZE / 2,
        boxShadow: SOFT_SHADOW,
      }}
      gestureRecognizers={tap}
    >
      <Text
        fontSize={label.length > 3 ? 15 : 22}
        fontWeight="semibold"
        color={isActive ? COLORS.WHITE : COLORS.INK}
      >
        {label}
      </Text>
    </View>
  );
};

export default RoundButton;
