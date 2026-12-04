import type React from "react";
import { useRef } from "react";
import { useSafeAreaInsets, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import ConfettiShower from "components/ConfettiShower";
import ControlBar from "components/ControlBar";
import LetterTile from "components/LetterTile";
import PieceView from "components/PieceView";
import { BACKGROUND } from "constants/COLORS";
import { PIECES } from "constants/PIECES";
import { TITLE } from "constants/TITLE";
import { usePile } from "hooks/usePile";
import { centreOf } from "utils/centreOf";

/** The control bar's height, and the room above and below it. */
const CONTROL_BAR_ROOM = 8 + 48 + 20;

// Every piece lies in one view that reaches the bottom of the screen, as UIKit sends a touch to a view only inside
// its parent, and a piece that fell out of a smaller one would stop answering taps. A falling view is drawn above its
// siblings only, so the control bar, drawn after the pieces' view, stays on top. Confetti gets a layer of its own
// that touches pass through, so it falls under the bar and never hides the pieces from a tap.
const App: React.FunctionComponent = () => {
  const insets = useSafeAreaInsets();
  const pile = usePile();
  const root = useRef<ViewRef>(null);

  // Tapping a piece blasts everything away from it, and the piece itself jumps.
  const handlePiecePress = (view: NativeView) => {
    const centre = centreOf(view);
    pile.blast(centre.x, centre.y);
  };

  // From the middle of the floor, where the pile lies, so everything flies up.
  const handleBoomPress = () => {
    if (root.current === null) {
      return;
    }
    const screen = root.current.getFrameInWindow();
    pile.blast(
      screen.x + screen.width / 2,
      screen.y + screen.height - insets.bottom
    );
  };

  return (
    <View ref={root} layout={{ flex: 1 }} style={{ background: BACKGROUND }}>
      <View
        layout={{
          flex: 1,
          flexDirection: "row",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          columnGap: 6,
          rowGap: 12,
          paddingTop: insets.top + CONTROL_BAR_ROOM,
          paddingHorizontal: 16,
        }}
      >
        {TITLE.map((letter) => (
          <LetterTile
            key={letter.letter}
            {...letter}
            ref={pile.register(`letter-${letter.letter}`)}
            onPress={handlePiecePress}
          />
        ))}
        {PIECES.map((piece) => (
          <PieceView
            key={piece.id}
            piece={piece}
            fall={pile.fall}
            ref={pile.register(piece.id)}
            onPress={handlePiecePress}
          />
        ))}
      </View>
      <View
        ref={pile.confettiLayer}
        layout={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
        isUserInteractionEnabled={false}
      >
        {Array.from({ length: pile.showers }, (_, shower) => (
          <ConfettiShower
            key={shower}
            shower={shower}
            top={insets.top + 4}
            register={pile.register}
          />
        ))}
      </View>
      <ControlBar
        top={insets.top + 8}
        status={pile.status}
        mode={pile.mode}
        isSlowMotion={pile.isSlowMotion}
        onDropPress={pile.toggle}
        onModePress={pile.cycleMode}
        onSlowMotionPress={pile.toggleSlowMotion}
        onRainPress={pile.rain}
        onBoomPress={handleBoomPress}
      />
    </View>
  );
};

export default App;
