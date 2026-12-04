import type React from "react";
import { View } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import Ball from "components/Ball";
import ChainLink from "components/ChainLink";
import { COLORS } from "constants/COLORS";
import {
  CHAIN_ROW_HEIGHT,
  LINK_DENSITY,
  LINK_THICKNESS,
  LINKS,
  PIN_FROM_MIDDLE,
  WRECKING_BALL,
  WRECKING_BALL_DENSITY,
  WRECKING_BALL_SIZE,
} from "constants/WRECKING_BALL";
import type { PileControls } from "hooks/usePile";

type WreckingBallProps = {
  /** Where the chain's row starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
};

const GIRDER_THICKNESS = 8;
const BOLT_SIZE = 10;
const STEEL_BALL: [string, string] = ["#a19cb8", COLORS.INK];

/** Places a piece `left` points from the pin, which is `PIN_FROM_MIDDLE` left of the screen's middle. */
const fromPin = (left: number, top: number) => ({
  left: "50%" as const,
  marginLeft: left - PIN_FROM_MIDDLE,
  top,
});

// A wrecking ball on a chain lying along a girder: when the screen drops, the chain swings down from the girder's
// end and the ball sweeps through everything below. The links are views joined to each other, so tapping one breaks
// the chain there. The girder and its bolt aren't pieces, so they stay up.
const WreckingBall: React.FunctionComponent<WreckingBallProps> = ({
  top,
  pile,
}) => {
  const pressPiece = (id: string) => (view: NativeView) => {
    pile.press(id, view);
  };
  const middle = top + CHAIN_ROW_HEIGHT / 2;

  return (
    <>
      <View
        layout={{
          position: "absolute",
          left: 16,
          right: "50%",
          marginRight: PIN_FROM_MIDDLE - GIRDER_THICKNESS / 2,
          top: middle - GIRDER_THICKNESS / 2,
          height: GIRDER_THICKNESS,
        }}
        style={{ background: COLORS.INK, cornerRadius: GIRDER_THICKNESS / 2 }}
      />
      {LINKS.map((link) => (
        <ChainLink
          key={link.id}
          position={fromPin(link.left, middle - LINK_THICKNESS / 2)}
          ref={pile.register(link.id, {
            mount: link.mount,
            density: LINK_DENSITY,
          })}
          onPress={pressPiece(link.id)}
        />
      ))}
      <Ball
        size={WRECKING_BALL_SIZE}
        colors={STEEL_BALL}
        position={fromPin(WRECKING_BALL.left, top)}
        ref={pile.register(WRECKING_BALL.id, {
          mount: WRECKING_BALL.mount,
          density: WRECKING_BALL_DENSITY,
        })}
        onPress={pressPiece(WRECKING_BALL.id)}
      />
      <View
        layout={{
          position: "absolute",
          ...fromPin(-BOLT_SIZE / 2, middle - BOLT_SIZE / 2),
          width: BOLT_SIZE,
          height: BOLT_SIZE,
        }}
        style={{ background: COLORS.INK, cornerRadius: BOLT_SIZE / 2 }}
      />
    </>
  );
};

export default WreckingBall;
