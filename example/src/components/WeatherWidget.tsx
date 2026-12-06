import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";
import type { Placement } from "types/Placement";
import { placedLayout } from "utils/placedLayout";

type WeatherWidgetProps = {
  /** Where the widget goes, if the screen places it itself rather than in a row. */
  placement?: Placement;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const WeatherWidget: React.FunctionComponent<WeatherWidgetProps> = ({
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
