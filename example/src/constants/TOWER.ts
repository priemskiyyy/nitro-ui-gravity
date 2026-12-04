import type { BlockKind } from "types/BlockKind";

/** How wide the tower's screen is, in points, centred in the window. */
export const TOWER_SCREEN_WIDTH = 370;

/** The tower's blocks: upright pillars, and slabs lying across each pair. */
export const PILLAR = { width: 16, height: 84 };
export const SLAB = { width: 124, height: 16 };

/** How far in from the screen's left the tower starts, in points, and how many storeys it has. */
const TOWER_LEFT = 226;
const STOREYS = 3;
const STOREY_HEIGHT = PILLAR.height + SLAB.height;

export const BUG_SIZE = 36;

/** Where the ball sits in the sling, its centre in points from the screen's left and its bottom. */
export const SLING_REST = { x: 74, bottom: 190 };
export const SLING_BALL_SIZE = 36;

/** How much heavier the ball is than a view of its size, so it knocks a pillar over rather than bouncing off it. */
export const SLING_BALL_DENSITY = 8;

/** How far in from a slab's ends the pillars under it stand, in points. */
const PILLAR_INSET = 4;

/** A piece of the tower: its id, its kind, and where its left and bottom edges are, in points. */
type Block = { id: string; kind: BlockKind; left: number; bottom: number };

/** A bug: its id, and where its left and bottom edges are, in points. */
type Bug = { id: string; left: number; bottom: number };

/** Each storey: two pillars just in from a slab's ends, and the slab across them. */
export const BLOCKS: Block[] = Array.from(
  { length: STOREYS },
  (_, storey): Block[] => {
    const bottom = storey * STOREY_HEIGHT;
    return [
      {
        id: `pillar-${String(storey)}-left`,
        kind: "PILLAR",
        left: TOWER_LEFT + PILLAR_INSET,
        bottom,
      },
      {
        id: `pillar-${String(storey)}-right`,
        kind: "PILLAR",
        left: TOWER_LEFT + SLAB.width - PILLAR_INSET - PILLAR.width,
        bottom,
      },
      {
        id: `slab-${String(storey)}`,
        kind: "SLAB",
        left: TOWER_LEFT,
        bottom: bottom + PILLAR.height,
      },
    ];
  }
).flat();

/** A bug in the middle of each storey, and one on the roof. */
export const BUGS: Bug[] = Array.from({ length: STOREYS + 1 }, (_, storey) => ({
  id: `bug-${String(storey)}`,
  left: TOWER_LEFT + (SLAB.width - BUG_SIZE) / 2,
  bottom: storey * STOREY_HEIGHT,
}));
