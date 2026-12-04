import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";

type WeatherWidgetProps = {
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const WeatherWidget: React.FunctionComponent<WeatherWidgetProps> = ({
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        width: "48%",
        height: 150,
        padding: 16,
        justifyContent: "space-between",
      }}
      style={{
        background: {
          type: "linear-gradient",
          colors: ["#5ec8ff", "#3a7bff"],
          start: { x: 0, y: 0 },
          end: { x: 1, y: 1 },
        },
        cornerRadius: 26,
        boxShadow: SOFT_SHADOW,
      }}
      gestureRecognizers={tap}
    >
      <Text fontSize={15} fontWeight="semibold" color={COLORS.WHITE}>
        Lisbon
      </Text>
      <Text fontSize={50} fontWeight="bold" color={COLORS.WHITE}>
        24°
      </Text>
      <Text fontSize={15} fontWeight="medium" color={COLORS.WHITE}>
        ☀️ Sunny
      </Text>
    </View>
  );
};

export default WeatherWidget;
