import type React from "react";
import type { ViewRef } from "nitro-ui-renderer";

import Card from "components/Card";
import Chip from "components/Chip";
import Counter from "components/Counter";
import Tile from "components/Tile";
import type { Piece } from "types/Piece";
import { assertUnreachable } from "utils/assertUnreachable";

type PieceViewProps = {
  piece: Piece;
  ref: React.Ref<ViewRef>;
};

const PieceView: React.FunctionComponent<PieceViewProps> = ({ piece, ref }) => {
  if (piece.type === "CARD") {
    return (
      <Card
        title={piece.title}
        detail={piece.detail}
        colors={piece.colors}
        ref={ref}
      />
    );
  }
  if (piece.type === "TILE") {
    return (
      <Tile
        emoji={piece.emoji}
        label={piece.label}
        colors={piece.colors}
        ref={ref}
      />
    );
  }
  if (piece.type === "CHIP") {
    return <Chip label={piece.label} ref={ref} />;
  }
  if (piece.type === "COUNTER") {
    return <Counter ref={ref} />;
  }
  return assertUnreachable(piece);
};

export default PieceView;
