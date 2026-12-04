import type React from "react";
import { View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";

type ScrewProps = {
  /** Where the screw's centre is, in points from its row's left or right end. */
  side: "LEFT" | "RIGHT";
  inset: number;
};

const SIZE = 10;

/** A screw head with a slot, holding a settings row up. */
const Screw: React.FunctionComponent<ScrewProps> = ({ side, inset }) => (
  <View
    layout={{
      position: "absolute",
      top: "50%",
      marginTop: -SIZE / 2,
      width: SIZE,
      height: SIZE,
      alignItems: "center",
      justifyContent: "center",
      ...(side === "LEFT"
        ? { left: inset - SIZE / 2 }
        : { right: inset - SIZE / 2 }),
    }}
    style={{
      background: {
        type: "linear-gradient",
        colors: ["#eeecf4", "#a9a4bb"],
        start: { x: 0, y: 0 },
        end: { x: 1, y: 1 },
      },
      cornerRadius: SIZE / 2,
    }}
  >
    <View
      layout={{ width: 6, height: 1.5 }}
      style={{ background: COLORS.INK_SOFT, rotate: -40 }}
    />
  </View>
);

export default Screw;
