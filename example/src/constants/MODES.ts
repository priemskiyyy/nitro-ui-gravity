import type { Mode } from "types/Mode";

type ModeSettings = {
  emoji: string;
  label: string;
  /** A share of gravity's usual strength. */
  gravityScale: number;
  /** The share of its speed a view keeps when it bounces. */
  bounciness: number;
  /** The mode the button switches to next. */
  next: Mode;
};

export const MODES: Record<Mode, ModeSettings> = {
  EARTH: {
    emoji: "🌍",
    label: "Earth",
    gravityScale: 1,
    bounciness: 0.25,
    next: "MOON",
  },
  MOON: {
    emoji: "🌙",
    label: "Moon",
    gravityScale: 0.17,
    bounciness: 0.25,
    next: "ZERO_G",
  },
  // With nothing to settle them, views would drift forever, so they lose a little more at each bounce.
  ZERO_G: {
    emoji: "🪐",
    label: "Zero-G",
    gravityScale: 0,
    bounciness: 0.6,
    next: "BOUNCY",
  },
  BOUNCY: {
    emoji: "🏀",
    label: "Bouncy",
    gravityScale: 1,
    bounciness: 0.92,
    next: "EARTH",
  },
};
