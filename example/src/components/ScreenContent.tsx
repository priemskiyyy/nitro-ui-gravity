import type React from "react";

import HomeScreen from "components/HomeScreen";
import BoardScreen from "components/BoardScreen";
import SettingsScreen from "components/SettingsScreen";
import TowerScreen from "components/TowerScreen";
import type { PileControls } from "hooks/usePile";
import type { Screen } from "types/Screen";
import { assertUnreachable } from "utils/assertUnreachable";

type ScreenContentProps = {
  screen: Screen;
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
};

const ScreenContent: React.FunctionComponent<ScreenContentProps> = ({
  screen,
  top,
  pile,
}) => {
  if (screen === "HOME") {
    return <HomeScreen top={top} pile={pile} />;
  }
  if (screen === "SETTINGS") {
    return <SettingsScreen top={top} pile={pile} />;
  }
  if (screen === "BOARD") {
    return <BoardScreen top={top} pile={pile} />;
  }
  if (screen === "TOWER") {
    return <TowerScreen top={top} pile={pile} />;
  }
  return assertUnreachable(screen);
};

export default ScreenContent;
