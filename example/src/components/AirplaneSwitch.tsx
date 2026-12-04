import type React from "react";
import { useState } from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";

import SwitchTrack from "components/SwitchTrack";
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
      <SwitchTrack isOn={isOn} />
    </View>
  );
};

export default AirplaneSwitch;
