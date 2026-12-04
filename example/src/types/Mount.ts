/** A view's size, in points. */
export type Size = { width: number; height: number };

/** Where a pin or screw goes through a view of a given size, in the view's own points from its top-left corner. */
export type Spot = (size: Size) => { x: number; y: number };

/**
 * How a view is held when its screen falls: not at all, by pins it always hangs from, by screws it hangs from only
 * once the screws are loosened, by a link to another piece, at a spot of its own, like the next link of a chain, or in
 * the sling, until a finger pulls it back and lets go. One pin lets a view swing; two hold it still.
 */
export type Mount =
  | { type: "FREE" }
  | { type: "PINNED"; spots: Spot[] }
  | { type: "SCREWED"; spots: Spot[] }
  | { type: "LINKED"; to: string; spot: Spot }
  | { type: "SLUNG" };
