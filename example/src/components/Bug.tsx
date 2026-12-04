import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { BUG_SIZE } from "constants/TOWER";
import { useTapGesture } from "hooks/useTapGesture";

type BugProps = {
  left: number;
  bottom: number;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

/** A bug living in the tower, to be knocked out of it. Its corners are rounded a little, so it slides but won't roll. */
const Bug: React.FunctionComponent<BugProps> = ({
  left,
  bottom,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      ref={ref}
      layout={{
        position: "absolute",
        left,
        bottom,
        width: BUG_SIZE,
        height: BUG_SIZE,
        alignItems: "center",
        justifyContent: "center",
      }}
      style={{ background: "#c9f7d4", cornerRadius: 12 }}
      gestureRecognizers={tap}
    >
      <Text fontSize={22}>🐛</Text>
    </View>
  );
};

export default Bug;
