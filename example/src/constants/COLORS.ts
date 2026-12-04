export const COLORS = {
  INK: "#1c1633",
  INK_SOFT: "#6b6585",
  WHITE: "#ffffff",
  CARD: "#ffffffeb",
  TRACK: "#e7e3f0",
  HOT_PINK: "#ff3d7f",
  VIOLET: "#7c4dff",
  GREEN: "#34c759",
  SHADOW: "#5b2a8626",
  STEEL: "#4a4560",
};

/** Cream at the top left, through pink, to sky blue at the bottom right. */
export const BACKGROUND = {
  type: "linear-gradient" as const,
  colors: ["#fff1d0", "#ffd6ea", "#d4e4ff"],
  start: { x: 0, y: 0 },
  end: { x: 1, y: 1 },
};
