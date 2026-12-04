import type React from "react";
import { View } from "nitro-ui-renderer";

import PrimaryButton from "components/PrimaryButton";
import RoundButton from "components/RoundButton";
import { MODES } from "constants/MODES";
import type { PileStatus } from "hooks/usePile";
import type { Mode } from "types/Mode";

type ControlBarProps = {
  /** Where the bar sits, in points from the top of the screen. */
  top: number;
  status: PileStatus;
  mode: Mode;
  isSlowMotion: boolean;
  onDropPress: () => void;
  onModePress: () => void;
  onSlowMotionPress: () => void;
  onRainPress: () => void;
  onBoomPress: () => void;
};

// Drawn after everything else, so it stays on top of whatever floats past it.
const ControlBar: React.FunctionComponent<ControlBarProps> = ({
  top,
  status,
  mode,
  isSlowMotion,
  onDropPress,
  onModePress,
  onSlowMotionPress,
  onRainPress,
  onBoomPress,
}) => (
  <View
    layout={{
      position: "absolute",
      top,
      left: 16,
      right: 16,
      flexDirection: "row",
      gap: 6,
    }}
  >
    <PrimaryButton status={status} onPress={onDropPress} />
    <RoundButton
      label={`${MODES[mode].emoji} ${MODES[mode].label}`}
      onPress={onModePress}
    />
    <RoundButton
      label="🐢"
      isActive={isSlowMotion}
      onPress={onSlowMotionPress}
    />
    <RoundButton label="🎉" onPress={onRainPress} />
    <RoundButton label="💥" onPress={onBoomPress} />
  </View>
);

export default ControlBar;
