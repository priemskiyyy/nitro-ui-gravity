import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";

type ChipProps = {
  label: string;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const Chip: React.FunctionComponent<ChipProps> = ({ label, ref, onPress }) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{ height: 34, paddingHorizontal: 14, justifyContent: "center" }}
      style={{ background: COLORS.CARD, cornerRadius: 17 }}
      gestureRecognizers={tap}
    >
      <Text fontSize={14} fontWeight="semibold" color={COLORS.INK}>
        {label}
      </Text>
    </View>
  );
};

export default Chip;
