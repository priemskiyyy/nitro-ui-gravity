import type React from "react";
import { Text, View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import type { PileStatus } from "hooks/usePile";
import { useTapGesture } from "hooks/useTapGesture";

const LABELS: Record<PileStatus, string> = {
  STILL: "Drop everything",
  FALLING: "Put it all back",
  RESTORING: "Coming back…",
};

type DropButtonProps = {
  status: PileStatus;
  onPress: () => void;
};

// Does what a shake does. Simulators have no motion sensors, so this is how to drop things there.
const DropButton: React.FunctionComponent<DropButtonProps> = ({
  status,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      layout={{
        height: 44,
        paddingHorizontal: 20,
        justifyContent: "center",
        marginTop: 16,
      }}
      style={{ background: COLORS.ACCENT, cornerRadius: 22 }}
      gestureRecognizers={tap}
    >
      <Text fontSize={17} fontWeight="semibold" color={COLORS.TEXT}>
        {LABELS[status]}
      </Text>
    </View>
  );
};

export default DropButton;
