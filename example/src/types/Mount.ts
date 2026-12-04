/** A view's size, in points. */
export type Size = { width: number; height: number };

/** Where a pin or screw goes through a view of a given size, in the view's own points from its top-left corner. */
export type Spot = (size: Size) => { x: number; y: number };

/**
 * How a view is held when its screen falls: not at all, by pins it always hangs from, or by screws it hangs from only
 * once the screws are loosened. One pin lets a view swing; two hold it still.
 */
export type Mount =
  | { type: "FREE" }
  | { type: "PINNED"; spots: Spot[] }
  | { type: "SCREWED"; spots: Spot[] };
