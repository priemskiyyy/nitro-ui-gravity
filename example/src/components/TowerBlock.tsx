import type React from "react";
import { View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { PILLAR, SLAB } from "constants/TOWER";
import { useTapGesture } from "hooks/useTapGesture";
import type { BlockKind } from "types/BlockKind";
import { assertUnreachable } from "utils/assertUnreachable";

type TowerBlockProps = {
  kind: BlockKind;
  left: number;
  bottom: number;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const looksOf = (kind: BlockKind) => {
  if (kind === "PILLAR") {
    return { size: PILLAR, colors: ["#b388ff", "#7c4dff"] };
  }
  if (kind === "SLAB") {
    return { size: SLAB, colors: ["#ffb199", "#ff3d7f"] };
  }
  return assertUnreachable(kind);
};

/** A candy-coloured block of the tower, standing on the floor or on the blocks below. */
const TowerBlock: React.FunctionComponent<TowerBlockProps> = ({
  kind,
  left,
  bottom,
  ref,
  onPress,
}) => {
  const tap = useTapGesture(onPress);
  const { size, colors } = looksOf(kind);

  return (
    <View
      ref={ref}
      layout={{ position: "absolute", left, bottom, ...size }}
      style={{
        background: {
          type: "linear-gradient",
          colors,
          start: { x: 0, y: 0 },
          end: { x: 1, y: 1 },
        },
        cornerRadius: 4,
      }}
      gestureRecognizers={tap}
    />
  );
};

export default TowerBlock;
