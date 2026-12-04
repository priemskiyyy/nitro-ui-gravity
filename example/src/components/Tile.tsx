import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";

type TileProps = {
  emoji: string;
  label: string;
  colors: [string, string];
  ref: React.Ref<ViewRef>;
};

const Tile: React.FunctionComponent<TileProps> = ({
  emoji,
  label,
  colors,
  ref,
}) => (
  <View
    ref={ref}
    layout={{
      width: "22%",
      aspectRatio: 1,
      alignItems: "center",
      justifyContent: "center",
    }}
    style={{
      background: {
        type: "linear-gradient",
        colors,
        start: { x: 0, y: 0 },
        end: { x: 1, y: 1 },
      },
      cornerRadius: 20,
      boxShadow: [
        { offsetX: 0, offsetY: 6, blurRadius: 16, color: "#00000059" },
      ],
    }}
  >
    <Text fontSize={30}>{emoji}</Text>
    <Text
      fontSize={13}
      fontWeight="semibold"
      color={COLORS.TEXT}
      layout={{ marginTop: 4 }}
    >
      {label}
    </Text>
  </View>
);

export default Tile;
