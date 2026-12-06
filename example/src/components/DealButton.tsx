import type React from "react";
import { Text, View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";

type DealButtonProps = {
  onPress: () => void;
};

/** Brings every card to this phone. */
const DealButton: React.FunctionComponent<DealButtonProps> = ({ onPress }) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      layout={{
        alignSelf: "flex-start",
        height: 34,
        paddingHorizontal: 14,
        justifyContent: "center",
      }}
      style={{ background: COLORS.CARD, cornerRadius: 17 }}
      gestureRecognizers={tap}
    >
      <Text fontSize={14} fontWeight="semibold" color={COLORS.INK}>
        🃏 Deal here
      </Text>
    </View>
  );
};

export default DealButton;
