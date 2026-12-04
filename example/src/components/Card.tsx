import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";

type CardProps = {
  title: string;
  detail: string;
  colors: [string, string];
  ref: React.Ref<ViewRef>;
};

const Card: React.FunctionComponent<CardProps> = ({
  title,
  detail,
  colors,
  ref,
}) => (
  <View
    ref={ref}
    layout={{
      width: "100%",
      height: 96,
      padding: 18,
      justifyContent: "center",
    }}
    style={{
      background: {
        type: "linear-gradient",
        colors,
        start: { x: 0, y: 0 },
        end: { x: 1, y: 1 },
      },
      cornerRadius: 24,
      boxShadow: [
        { offsetX: 0, offsetY: 8, blurRadius: 24, color: "#00000066" },
      ],
    }}
  >
    <Text fontSize={22} fontWeight="bold" color={COLORS.TEXT}>
      {title}
    </Text>
    <Text fontSize={15} color={COLORS.TEXT} layout={{ marginTop: 4 }}>
      {detail}
    </Text>
  </View>
);

export default Card;
