import type React from "react";
import { useSafeAreaInsets, View } from "nitro-ui-renderer";

import Header from "components/Header";
import PieceView from "components/PieceView";
import { COLORS } from "constants/COLORS";
import { PIECES } from "constants/PIECES";
import { usePile } from "hooks/usePile";

// Every piece is a child of this one view, which covers the screen, so nothing clips a piece as it falls.
const App: React.FunctionComponent = () => {
  const insets = useSafeAreaInsets();
  const { status, register, toggle } = usePile();

  return (
    <View
      layout={{
        flex: 1,
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 12,
        paddingTop: insets.top + 16,
        paddingHorizontal: 16,
      }}
      style={{ background: COLORS.BACKGROUND }}
    >
      <Header status={status} onDropPress={toggle} />
      {PIECES.map((piece) => (
        <PieceView key={piece.id} piece={piece} ref={register(piece.id)} />
      ))}
    </View>
  );
};

export default App;
