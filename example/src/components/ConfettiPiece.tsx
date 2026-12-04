import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";

import { CONFETTI_SIZE } from "constants/CONFETTI";

type ConfettiPieceProps = {
  emoji: string;
  left: number;
  top: number;
  ref: React.Ref<ViewRef>;
};

const ConfettiPiece: React.FunctionComponent<ConfettiPieceProps> = ({
  emoji,
  left,
  top,
  ref,
}) => (
  <View
    ref={ref}
    layout={{
      position: "absolute",
      left,
      top,
      width: CONFETTI_SIZE,
      height: CONFETTI_SIZE,
      alignItems: "center",
      justifyContent: "center",
    }}
    // Emoji are round enough to roll, and a round body slips between a board's pegs.
    style={{ cornerRadius: CONFETTI_SIZE / 2 }}
  >
    <Text fontSize={24}>{emoji}</Text>
  </View>
);

export default ConfettiPiece;
