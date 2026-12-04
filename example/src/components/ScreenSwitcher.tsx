import type React from "react";
import { View } from "nitro-ui-renderer";

import ScreenTab from "components/ScreenTab";
import { COLORS } from "constants/COLORS";
import { SWITCHER_HEIGHT } from "constants/LAYOUT";
import { SCREEN_ORDER, SCREENS } from "constants/SCREENS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import type { Screen } from "types/Screen";

type ScreenSwitcherProps = {
  /** Where the switcher sits, in points from the top of the screen. */
  top: number;
  screen: Screen;
  onPress: (screen: Screen) => void;
};

// Drawn after the screens, like the control bar, so it stays on top of whatever flies past. It sits at the top rather
// than the bottom, where it would hide the pile.
const ScreenSwitcher: React.FunctionComponent<ScreenSwitcherProps> = ({
  top,
  screen,
  onPress,
}) => (
  <View
    layout={{
      position: "absolute",
      top,
      left: 16,
      right: 16,
      height: SWITCHER_HEIGHT,
      flexDirection: "row",
      padding: 4,
      gap: 4,
    }}
    style={{
      background: COLORS.CARD,
      cornerRadius: SWITCHER_HEIGHT / 2,
      boxShadow: SOFT_SHADOW,
    }}
  >
    {SCREEN_ORDER.map((each) => (
      <ScreenTab
        key={each}
        label={`${SCREENS[each].emoji} ${SCREENS[each].label}`}
        isSelected={each === screen}
        onPress={() => {
          onPress(each);
        }}
      />
    ))}
  </View>
);

export default ScreenSwitcher;
