import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";

type TaglineProps = {
  text: string;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const Tagline: React.FunctionComponent<TaglineProps> = ({
  text,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        height: 36,
        paddingHorizontal: 16,
        justifyContent: "center",
        marginHorizontal: "auto",
      }}
      style={{ background: COLORS.CARD, cornerRadius: 18 }}
      gestureRecognizers={tap}
    >
      <Text fontSize={15} fontWeight="semibold" color={COLORS.INK}>
        {text}
      </Text>
    </View>
  );
};

export default Tagline;
