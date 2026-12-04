import type React from "react";
import { View } from "nitro-ui-renderer";

import { SLING_BALL_SIZE, SLING_REST } from "constants/TOWER";

const WOOD = "#9a5b34";
const THICKNESS = 8;
const PRONG_HEIGHT = 44;
/** How far each prong is from the ball's centre: just past its edge, where the sling's band is tied. */
const REACH = SLING_BALL_SIZE / 2 + 8;
const CROSSPIECE = SLING_REST.bottom - PRONG_HEIGHT - THICKNESS;

/** The straight pieces of wood the stand is made of, in points from the screen's left and its bottom. */
const PLANKS = [
  {
    id: "post",
    left: SLING_REST.x - THICKNESS / 2 - 1,
    bottom: 0,
    width: THICKNESS + 2,
    height: CROSSPIECE,
  },
  {
    id: "crosspiece",
    left: SLING_REST.x - REACH - THICKNESS / 2,
    bottom: CROSSPIECE,
    width: 2 * REACH + THICKNESS,
    height: THICKNESS,
  },
  ...[-REACH, REACH].map((side) => ({
    id: `prong-${String(side)}`,
    left: SLING_REST.x + side - THICKNESS / 2,
    bottom: CROSSPIECE + THICKNESS,
    width: THICKNESS,
    height: PRONG_HEIGHT,
  })),
];

// A slingshot's stand: a post, a crosspiece and two prongs, whose tops are level with the ball's centre, where the
// band is tied. It isn't part of the fall, so it stays standing, and the ball flies in front of it.
const Slingshot: React.FunctionComponent = () =>
  PLANKS.map(({ id, ...place }) => (
    <View
      key={id}
      layout={{ position: "absolute", ...place }}
      style={{ background: WOOD, cornerRadius: THICKNESS / 2 }}
    />
  ));

export default Slingshot;
