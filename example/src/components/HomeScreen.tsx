import type React from "react";
import { View } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import LetterTile from "components/LetterTile";
import PieceView from "components/PieceView";
import { PIECES } from "constants/PIECES";
import { TITLE } from "constants/TITLE";
import type { PileControls } from "hooks/usePile";

type HomeScreenProps = {
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
};

// Tapping a piece blasts everything away from it, and the piece itself jumps.
const HomeScreen: React.FunctionComponent<HomeScreenProps> = ({
  top,
  pile,
}) => {
  const pressPiece = (id: string) => (view: NativeView) => {
    pile.press(id, view);
  };

  return (
    <View
      layout={{
        flex: 1,
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-between",
        alignItems: "center",
        columnGap: 6,
        rowGap: 12,
        paddingTop: top,
        paddingHorizontal: 16,
      }}
    >
      {TITLE.map((letter) => (
        <LetterTile
          key={letter.letter}
          {...letter}
          ref={pile.register(`letter-${letter.letter}`)}
          onPress={pressPiece(`letter-${letter.letter}`)}
        />
      ))}
      {PIECES.map((piece) => (
        <PieceView
          key={piece.id}
          piece={piece}
          fall={pile.fall}
          ref={pile.register(piece.id)}
          onPress={pressPiece(piece.id)}
        />
      ))}
    </View>
  );
};

export default HomeScreen;
