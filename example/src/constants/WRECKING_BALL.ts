import type { Mount } from "types/Mount";

/** A chain link's length and thickness, in points: a ring whose round ends make it fall as a capsule. */
export const LINK_LENGTH = 26;
export const LINK_THICKNESS = 12;

/** How far each link overlaps the next, in points. Two links are joined in the middle of their overlap. */
const LINK_OVERLAP = 8;

const LINK_COUNT = 8;
const LINK_PITCH = LINK_LENGTH - LINK_OVERLAP;

export const WRECKING_BALL_SIZE = 44;

/**
 * How dense the iron is, as a share of a view's usual density. The ball outweighs a widget, and the chain, though
 * lighter, is heavy enough to carry the ball without its joints pulling apart: a chain of feathers would stretch.
 */
export const LINK_DENSITY = 8;
export const WRECKING_BALL_DENSITY = 25;

/** How tall the row the chain lies in is, in points. */
export const CHAIN_ROW_HEIGHT = WRECKING_BALL_SIZE;

/** A piece of the chain: its id, where its left edge is in points from the girder's pin, and how it hangs. */
type ChainPiece = { id: string; left: number; mount: Mount };

const linkId = (index: number) => `chain-link-${String(index)}`;

/** Where the chain starts, in points from the pin: the pin goes through the middle of the first link's round end. */
const CHAIN_START = -LINK_THICKNESS / 2;

/**
 * The links, left to right from the pin: the first pinned through its round end, and each of the rest linked to the
 * one before, in the middle of their overlap.
 */
export const LINKS: ChainPiece[] = Array.from(
  { length: LINK_COUNT },
  (_, index) => ({
    id: linkId(index),
    left: CHAIN_START + index * LINK_PITCH,
    mount:
      index === 0
        ? {
            type: "PINNED",
            spots: [() => ({ x: LINK_THICKNESS / 2, y: LINK_THICKNESS / 2 })],
          }
        : {
            type: "LINKED",
            to: linkId(index - 1),
            spot: () => ({ x: LINK_OVERLAP / 2, y: LINK_THICKNESS / 2 }),
          },
  })
);

/** The ball at the end of the chain, overlapping the last link as the links overlap each other. */
export const WRECKING_BALL: ChainPiece = {
  id: "wrecking-ball",
  left:
    CHAIN_START + (LINK_COUNT - 1) * LINK_PITCH + LINK_LENGTH - LINK_OVERLAP,
  mount: {
    type: "LINKED",
    to: linkId(LINK_COUNT - 1),
    spot: () => ({ x: LINK_OVERLAP / 2, y: WRECKING_BALL_SIZE / 2 }),
  },
};

/**
 * How far the pin is left of the screen's middle, in points, so the chain and the ball together sit in the middle:
 * the girder reaches in from the left to it.
 */
export const PIN_FROM_MIDDLE =
  (CHAIN_START + WRECKING_BALL.left + WRECKING_BALL_SIZE) / 2;
