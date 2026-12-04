import type React from "react";
import { Text, View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";

type ScreenTabProps = {
  label: string;
  isSelected: boolean;
  onPress: () => void;
};

/** One screen's tab in the switcher, filled in dark while it's the one showing. */
const ScreenTab: React.FunctionComponent<ScreenTabProps> = ({
  label,
  isSelected,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      layout={{ flex: 1, alignItems: "center", justifyContent: "center" }}
      style={{
        background: isSelected ? COLORS.INK : "#00000000",
        cornerRadius: 16,
      }}
      gestureRecognizers={tap}
    >
      <Text
        fontSize={14}
        fontWeight="semibold"
        color={isSelected ? COLORS.WHITE : COLORS.INK}
      >
        {label}
      </Text>
    </View>
  );
};

export default ScreenTab;
