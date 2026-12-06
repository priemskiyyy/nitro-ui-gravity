import type React from "react";
import { useRef, useState } from "react";
import { useSafeAreaInsets, View, type ViewRef } from "nitro-ui-renderer";

import ConfettiShower from "components/ConfettiShower";
import ControlBar from "components/ControlBar";
import ScreenContent from "components/ScreenContent";
import ScreenSwitcher from "components/ScreenSwitcher";
import { BACKGROUND } from "constants/COLORS";
import { CONTENT_TOP, CONTROL_BAR_TOP, SWITCHER_TOP } from "constants/LAYOUT";
import { SCREENS } from "constants/SCREENS";
import { SCREEN_GAP, THROW_EDGE } from "constants/THROW";
import { usePair } from "hooks/usePair";
import { usePile } from "hooks/usePile";
import type { Screen } from "types/Screen";

// Every screen fills the window, as UIKit sends a touch to a view only inside its parent, and a piece that fell out of
// a smaller one would stop answering taps. A falling view is drawn above its siblings only, so the control bar and the
// switcher, drawn after the screen, stay on top. Confetti gets a layer of its own that touches pass through, so it
// falls under the bars and never hides the pieces from a tap.
const App: React.FunctionComponent = () => {
  const insets = useSafeAreaInsets();
  const [screen, setScreen] = useState<Screen>("HOME");
  const pair = usePair();
  const pile = usePile({
    shouldToss: SCREENS[screen].shouldToss,
    shouldSteady: SCREENS[screen].shouldSteady,
    opening:
      SCREENS[screen].canThrow && pair.pair !== null
        ? { edge: THROW_EDGE, pair: pair.pair, gap: SCREEN_GAP }
        : null,
  });
  const root = useRef<ViewRef>(null);

  // From the middle of the floor, where the pile lies, so everything flies up.
  const handleBoomPress = () => {
    if (root.current === null) {
      return;
    }
    const window = root.current.getFrameInWindow();
    pile.blast(
      window.x + window.width / 2,
      window.y + window.height - insets.bottom
    );
  };

  // A fallen screen rewinds before the next one shows, so no piece is left lying where it fell.
  const handleScreenPress = (next: Screen) => {
    if (next === screen) {
      return;
    }
    if (SCREENS[next].canThrow) {
      pair.open();
    }
    pile.bringHome().then(
      () => {
        setScreen(next);
      },
      (error: unknown) => {
        console.error(error);
      }
    );
  };

  return (
    <View ref={root} layout={{ flex: 1 }} style={{ background: BACKGROUND }}>
      <ScreenContent
        screen={screen}
        top={insets.top + CONTENT_TOP}
        pile={pile}
        pair={pair}
      />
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
        top={insets.top + CONTROL_BAR_TOP}
        status={pile.status}
        mode={pile.mode}
        isSlowMotion={pile.isSlowMotion}
        onDropPress={pile.toggle}
        onModePress={pile.cycleMode}
        onSlowMotionPress={pile.toggleSlowMotion}
        onRainPress={pile.rain}
        onBoomPress={handleBoomPress}
      />
      <ScreenSwitcher
        top={insets.top + SWITCHER_TOP}
        screen={screen}
        onPress={handleScreenPress}
      />
    </View>
  );
};

export default App;
