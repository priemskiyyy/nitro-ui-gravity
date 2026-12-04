import type React from "react";
import { Text, View } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import Ball from "components/Ball";
import BoardWall from "components/BoardWall";
import LargeTitle from "components/LargeTitle";
import Peg from "components/Peg";
import { COLORS } from "constants/COLORS";
import {
  BALL_SIZE,
  BALLS,
  BIN_WALLS,
  BOARD_WIDTH,
  HOPPER_TOP,
  PEG_SIZE,
  PEGS,
  PEGS_TOP,
  RAILS,
  RAILS_RISE,
  WALL_WIDTH,
} from "constants/BOARD";
import { atBottom, atCentre, atTop } from "constants/SPOTS";
import type { PileControls } from "hooks/usePile";
import type { Mount } from "types/Mount";

/** Pinned through its centre, a peg turns only when something hits it. */
const PEG: Mount = { type: "PINNED", spots: [atCentre] };

/** Pinned at both ends, a wall holds still. */
const WALL: Mount = { type: "PINNED", spots: [atTop, atBottom] };

type BoardScreenProps = {
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
};

// A Galton board made of views: pegs pinned through their centres, rails and walls between the bins pinned at both
// ends, and a hopper of balls that pours through them. The title stays up, as the board's frame.
const BoardScreen: React.FunctionComponent<BoardScreenProps> = ({
  top,
  pile,
}) => {
  const pressPiece = (id: string) => (view: NativeView) => {
    pile.press(id, view);
  };

  return (
    <View layout={{ flex: 1, alignItems: "center" }}>
      <View layout={{ flex: 1, width: BOARD_WIDTH }}>
        <View layout={{ position: "absolute", top, left: 0, right: 0, gap: 4 }}>
          <LargeTitle text="Galton board" />
          <View layout={{ paddingHorizontal: 4 }}>
            <Text fontSize={15} color={COLORS.INK_SOFT}>
              Pegs are pinned views. Tap one to pull it out.
            </Text>
          </View>
        </View>
        {BALLS.map((ball) => (
          <Ball
            key={ball.id}
            size={BALL_SIZE}
            colors={ball.colors}
            position={{
              left: ball.x - BALL_SIZE / 2,
              top: top + HOPPER_TOP + ball.y - BALL_SIZE / 2,
            }}
            ref={pile.register(ball.id)}
            onPress={pressPiece(ball.id)}
          />
        ))}
        {PEGS.map((peg) => (
          <Peg
            key={peg.id}
            left={peg.x - PEG_SIZE / 2}
            top={top + PEGS_TOP + peg.y - PEG_SIZE / 2}
            ref={pile.register(peg.id, { mount: PEG })}
            onPress={pressPiece(peg.id)}
          />
        ))}
        {BIN_WALLS.map((wall) => (
          <BoardWall
            key={wall.id}
            left={wall.x - WALL_WIDTH / 2}
            ref={pile.register(wall.id, { mount: WALL })}
            onPress={pressPiece(wall.id)}
          />
        ))}
        {RAILS.map((rail) => (
          <BoardWall
            key={rail.id}
            left={rail.x - WALL_WIDTH / 2}
            top={top + PEGS_TOP - RAILS_RISE}
            ref={pile.register(rail.id, { mount: WALL })}
            onPress={pressPiece(rail.id)}
          />
        ))}
      </View>
    </View>
  );
};

export default BoardScreen;
