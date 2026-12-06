import type React from "react";

import HomeScreen from "components/HomeScreen";
import BoardScreen from "components/BoardScreen";
import SettingsScreen from "components/SettingsScreen";
import ThrowScreen from "components/ThrowScreen";
import TowerScreen from "components/TowerScreen";
import type { PairControls } from "hooks/usePair";
import type { PileControls } from "hooks/usePile";
import type { Screen } from "types/Screen";
import { assertUnreachable } from "utils/assertUnreachable";

type ScreenContentProps = {
  screen: Screen;
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
  pair: PairControls;
};

const ScreenContent: React.FunctionComponent<ScreenContentProps> = ({
  screen,
  top,
  pile,
  pair,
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
  if (screen === "THROW") {
    return (
      <ThrowScreen
        top={top}
        pile={pile}
        canThrow={pair.pair !== null}
        partnerName={pair.partnerName}
      />
    );
  }
  return assertUnreachable(screen);
};

export default ScreenContent;
