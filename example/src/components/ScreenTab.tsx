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
      layout={{
        flexGrow: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 4,
      }}
      style={{
        background: isSelected ? COLORS.INK : "#00000000",
        cornerRadius: 16,
      }}
      gestureRecognizers={tap}
    >
      <Text
        fontSize={13}
        fontWeight="semibold"
        numberOfLines={1}
        color={isSelected ? COLORS.WHITE : COLORS.INK}
      >
        {label}
      </Text>
    </View>
  );
};

export default ScreenTab;
