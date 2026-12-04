import type React from "react";
import { useEffect, useEffectEvent } from "react";
import { Text, View } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import Ball from "components/Ball";
import Bug from "components/Bug";
import LargeTitle from "components/LargeTitle";
import Slingshot from "components/Slingshot";
import TowerBlock from "components/TowerBlock";
import { COLORS } from "constants/COLORS";
import {
  BLOCKS,
  BUGS,
  SLING_BALL_DENSITY,
  SLING_BALL_SIZE,
  SLING_REST,
  TOWER_SCREEN_WIDTH,
} from "constants/TOWER";
import type { PileControls } from "hooks/usePile";
import type { Mount } from "types/Mount";

type TowerScreenProps = {
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
};

const SLUNG: Mount = { type: "SLUNG" };

/** How long the fall waits once the tower is home, in milliseconds, by when layout has placed every piece. */
const ARM_DELAY = 150;

// A tower of blocks with bugs in it, and a ball in a slingshot to knock them out with: pull the ball back and let go.
// The screen's fall is on whenever the tower is home, when the screen shows and again each time it's put back,
// steadied, so the tower stands until the ball hits it and the ball is always ready to pull. The title and the
// slingshot's stand aren't pieces, so they stay up.
const TowerScreen: React.FunctionComponent<TowerScreenProps> = ({
  top,
  pile,
}) => {
  const arm = useEffectEvent(() => {
    if (pile.status === "STILL") {
      pile.toggle();
    }
  });

  useEffect(() => {
    if (pile.status !== "STILL") {
      return undefined;
    }
    const timer = setTimeout(arm, ARM_DELAY);
    return () => {
      clearTimeout(timer);
    };
  }, [pile.status]);

  const pressPiece = (id: string) => (view: NativeView) => {
    pile.press(id, view);
  };

  return (
    <View layout={{ flex: 1, alignItems: "center" }}>
      <View layout={{ flex: 1, width: TOWER_SCREEN_WIDTH }}>
        <View layout={{ position: "absolute", top, left: 0, right: 0, gap: 4 }}>
          <LargeTitle text="Tower" />
          <View layout={{ paddingHorizontal: 4 }}>
            <Text fontSize={15} color={COLORS.INK_SOFT}>
              Pull the ball back and let go. Knock the bugs out.
            </Text>
          </View>
        </View>
        <Slingshot />
        {BLOCKS.map((block) => (
          <TowerBlock
            key={block.id}
            kind={block.kind}
            left={block.left}
            bottom={block.bottom}
            ref={pile.register(block.id)}
            onPress={pressPiece(block.id)}
          />
        ))}
        {BUGS.map((bug) => (
          <Bug
            key={bug.id}
            left={bug.left}
            bottom={bug.bottom}
            ref={pile.register(bug.id)}
            onPress={pressPiece(bug.id)}
          />
        ))}
        <Ball
          size={SLING_BALL_SIZE}
          colors={["#ffd36e", "#ff7a3d"]}
          position={{
            left: SLING_REST.x - SLING_BALL_SIZE / 2,
            bottom: SLING_REST.bottom - SLING_BALL_SIZE / 2,
          }}
          ref={pile.register("sling-ball", {
            mount: SLUNG,
            density: SLING_BALL_DENSITY,
          })}
        />
      </View>
    </View>
  );
};

export default TowerScreen;
