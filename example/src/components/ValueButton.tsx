import type React from "react";
import { Text, View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";

type ValueButtonProps = {
  value: string;
  /** Without one, the value only shows, and a tap goes to the row. */
  onPress?: () => void;
};

/** A setting's value and a chevron, at the end of its row. */
const ValueButton: React.FunctionComponent<ValueButtonProps> = ({
  value,
  onPress,
}) => {
  const tap = useTapGesture(() => {
    onPress?.();
  });

  return (
    <View
      layout={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        paddingVertical: 8,
        paddingLeft: 8,
      }}
      gestureRecognizers={onPress === undefined ? [] : tap}
    >
      <Text fontSize={16} color={COLORS.INK_SOFT}>
        {value}
      </Text>
      <Text fontSize={18} fontWeight="semibold" color={COLORS.INK_SOFT}>
        ›
      </Text>
    </View>
  );
};

export default ValueButton;
