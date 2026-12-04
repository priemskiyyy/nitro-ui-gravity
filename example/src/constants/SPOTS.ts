import type { Spot } from "types/Mount";

/** How far a row's screws are from its ends, in points. */
export const SCREW_INSET = 13;

/** A view's centre: a pin there holds it in place, turning only when something hits it. */
export const atCentre: Spot = ({ width, height }) => ({
  x: width / 2,
  y: height / 2,
});

/** The middles of a thin view's rounded ends, at its top and its bottom. */
export const atTop: Spot = ({ width }) => ({ x: width / 2, y: width / 2 });
export const atBottom: Spot = ({ width, height }) => ({
  x: width / 2,
  y: height - width / 2,
});

/** The screw at a row's left end, and the one at its right. */
export const atLeftScrew: Spot = ({ height }) => ({
  x: SCREW_INSET,
  y: height / 2,
});
export const atRightScrew: Spot = ({ width, height }) => ({
  x: width - SCREW_INSET,
  y: height / 2,
});
