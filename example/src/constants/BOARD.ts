import { TITLE } from "constants/TITLE";

const CANDY: [string, string] = ["#ff7a7a", "#ff3d7f"];

/** How far apart the board's columns of pegs are, and how many there are. */
const COLUMN = 44;
const COLUMNS = 8;

export const BOARD_WIDTH = COLUMN * COLUMNS;

export const BALL_SIZE = 24;
export const PEG_SIZE = 10;
/** How thick the board's walls are, and how tall the walls between its bins. */
export const WALL_WIDTH = 6;
export const BIN_WALL_HEIGHT = 150;

/** Where the hopper of balls and the pegs start, in points below the board's title. */
export const HOPPER_TOP = 96;
export const PEGS_TOP = 214;

type Place = { id: string; x: number; y: number };

const HOPPER_ROWS = 3;
const HOPPER_COLUMNS = 10;
const BALL_SPACING = 32;

/** The balls' centres in the hopper, from its top left: rows of ten, each a candy colour. */
export const BALLS: (Place & { colors: [string, string] })[] = Array.from(
  { length: HOPPER_ROWS * HOPPER_COLUMNS },
  (_, index) => ({
    id: `ball-${String(index)}`,
    x:
      (BOARD_WIDTH - (HOPPER_COLUMNS - 1) * BALL_SPACING) / 2 +
      (index % HOPPER_COLUMNS) * BALL_SPACING,
    y: BALL_SIZE / 2 + Math.floor(index / HOPPER_COLUMNS) * (BALL_SIZE + 6),
    colors: TITLE[index % TITLE.length]?.colors ?? CANDY,
  })
);

const PEG_ROWS = 7;
const PEG_ROW_SPACING = 38;

// Rows take turns between pegs in the gaps of the columns and pegs on their lines, so a ball can't fall straight
// through: at every row it goes left or right, which piles them up in a bell curve.
const pegsInRow = (row: number): Place[] => {
  const isOffset = row % 2 === 0;
  const count = isOffset ? COLUMNS : COLUMNS + 1;
  return Array.from({ length: count }, (_, index) => ({
    id: `peg-${String(row)}-${String(index)}`,
    x: (isOffset ? COLUMN / 2 : 0) + index * COLUMN,
    y: row * PEG_ROW_SPACING,
  }));
};

/** The pegs' centres, from the top left of the pegs. */
export const PEGS: Place[] = Array.from({ length: PEG_ROWS }, (_, row) =>
  pegsInRow(row)
).flat();

/** The centres of the walls between the bins, on the inner lines of the columns. */
export const BIN_WALLS: Place[] = Array.from(
  { length: COLUMNS - 1 },
  (_, index) => ({
    id: `bin-wall-${String(index)}`,
    x: (index + 1) * COLUMN,
    y: 0,
  })
);

/**
 * How far outside the outer pegs the board's side rails run, in points. Closer, and a ball could sit wedged between a
 * rail and a peg; further, and one could rest on an outer peg against the rail.
 */
const RAIL_GAP = 12;

/** Where the side rails start, in points above the first row of pegs. */
export const RAILS_RISE = 30;

/** The centres of the rails down each side of the board, from above the pegs to the floor, which wall in the bins. */
export const RAILS: Place[] = [
  { id: "rail-left", x: -RAIL_GAP, y: 0 },
  { id: "rail-right", x: BOARD_WIDTH + RAIL_GAP, y: 0 },
];
