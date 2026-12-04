import type React from "react";
import { View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { COLORS } from "constants/COLORS";
import { PEG_SIZE } from "constants/PLAYGROUND";
import { useTapGesture } from "hooks/useTapGesture";

type PegProps = {
  left: number;
  top: number;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

/** A peg of the board: round, and pinned through its centre, so balls glance off it. */
const Peg: React.FunctionComponent<PegProps> = ({
  left,
  top,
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
        top,
        width: PEG_SIZE,
        height: PEG_SIZE,
      }}
      style={{ background: COLORS.INK, cornerRadius: PEG_SIZE / 2 }}
      gestureRecognizers={tap}
    />
  );
};

export default Peg;
