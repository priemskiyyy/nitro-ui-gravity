import type React from "react";
import { View } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import LetterTile from "components/LetterTile";
import PieceView from "components/PieceView";
import WreckingBall from "components/WreckingBall";
import { PIECES } from "constants/PIECES";
import { TITLE } from "constants/TITLE";
import { CHAIN_ROW_HEIGHT } from "constants/WRECKING_BALL";
import type { PileControls } from "hooks/usePile";

type HomeScreenProps = {
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
};

/** The space between the chain's row and the rows below it, in points. */
const ROW_GAP = 12;

// Tapping a piece blasts everything away from it, and the piece itself jumps. The wrecking ball's chain lies along
// the top, over a screen of its own size, so its pieces still take taps wherever they swing.
const HomeScreen: React.FunctionComponent<HomeScreenProps> = ({
  top,
  pile,
}) => {
  const pressPiece = (id: string) => (view: NativeView) => {
    pile.press(id, view);
  };

  return (
    <View layout={{ flex: 1 }}>
      <View
        layout={{
          flex: 1,
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          columnGap: 6,
          rowGap: ROW_GAP,
          paddingTop: top + CHAIN_ROW_HEIGHT + ROW_GAP,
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
      <WreckingBall top={top} pile={pile} />
    </View>
  );
};

export default HomeScreen;
