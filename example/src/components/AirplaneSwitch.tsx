import type React from "react";
import { useState } from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { useTapGesture } from "hooks/useTapGesture";

type AirplaneSwitchProps = {
  emoji: string;
  ref: React.Ref<ViewRef>;
};

// Another control that keeps working wherever it lands.
const AirplaneSwitch: React.FunctionComponent<AirplaneSwitchProps> = ({
  emoji,
  ref,
}) => {
  const [isOn, setIsOn] = useState(true);
  const tap = useTapGesture(() => {
    setIsOn((wasOn) => !wasOn);
  });

  return (
    <View
      ref={ref}
      layout={{
        height: 56,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
      }}
      style={{
        background: COLORS.CARD,
        cornerRadius: 28,
        boxShadow: SOFT_SHADOW,
      }}
      gestureRecognizers={tap}
    >
      <Text fontSize={22}>{emoji}</Text>
      <View
        layout={{
          width: 51,
          height: 31,
          padding: 2,
          alignItems: isOn ? "flex-end" : "flex-start",
        }}
        style={{
          background: isOn ? COLORS.GREEN : COLORS.TRACK,
          cornerRadius: 15.5,
        }}
      >
        <View
          layout={{ width: 27, height: 27 }}
          style={{ background: COLORS.WHITE, cornerRadius: 13.5 }}
        />
      </View>
    </View>
  );
};

export default AirplaneSwitch;
