import type React from "react";
import { Text, View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";

type RoundButtonProps = {
  /** What the button shows: an emoji, or an emoji and a word. */
  label: string;
  onPress: () => void;
};

const RoundButton: React.FunctionComponent<RoundButtonProps> = ({
  label,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      layout={{
        minWidth: 52,
        height: 52,
        paddingHorizontal: 12,
        alignItems: "center",
        justifyContent: "center",
      }}
      style={{
        background: COLORS.CARD,
        cornerRadius: 26,
        boxShadow: SOFT_SHADOW,
      }}
      gestureRecognizers={tap}
    >
      <Text
        fontSize={label.length > 3 ? 15 : 24}
        fontWeight="semibold"
        color={COLORS.INK}
      >
        {label}
      </Text>
    </View>
  );
};

export default RoundButton;
