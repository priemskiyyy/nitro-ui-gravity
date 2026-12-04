import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";

type LargeTitleProps = {
  text: string;
  ref?: React.Ref<ViewRef>;
  onPress?: (view: NativeView) => void;
};

/** A screen's title, large and bold, as iOS puts it at the top of a list. */
const LargeTitle: React.FunctionComponent<LargeTitleProps> = ({
  text,
  ref,
  onPress,
}) => {
  const tap = useTapGesture((view) => {
    onPress?.(view);
  });

  return (
    <View
      ref={ref}
      layout={{ alignSelf: "flex-start", paddingHorizontal: 4 }}
      gestureRecognizers={onPress === undefined ? [] : tap}
    >
      <Text fontSize={34} fontWeight="bold" color={COLORS.INK}>
        {text}
      </Text>
    </View>
  );
};

export default LargeTitle;
