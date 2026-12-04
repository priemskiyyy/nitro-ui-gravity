import type React from "react";
import { Text, View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import type { PileStatus } from "hooks/usePile";
import { useTapGesture } from "hooks/useTapGesture";

const LABELS: Record<PileStatus, string> = {
  STILL: "Drop it",
  FALLING: "Put it back",
  RESTORING: "Coming back…",
};

type PrimaryButtonProps = {
  status: PileStatus;
  onPress: () => void;
};

// Does what a shake does. Simulators have no motion sensors, so this is how to drop things there.
const PrimaryButton: React.FunctionComponent<PrimaryButtonProps> = ({
  status,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      layout={{
        flex: 1,
        height: 52,
        alignItems: "center",
        justifyContent: "center",
      }}
      style={{
        background: {
          type: "linear-gradient",
          colors: [COLORS.HOT_PINK, COLORS.VIOLET],
          start: { x: 0, y: 0.5 },
          end: { x: 1, y: 0.5 },
        },
        cornerRadius: 26,
        boxShadow: SOFT_SHADOW,
      }}
      gestureRecognizers={tap}
    >
      <Text fontSize={17} fontWeight="bold" color={COLORS.WHITE}>
        {LABELS[status]}
      </Text>
    </View>
  );
};

export default PrimaryButton;
