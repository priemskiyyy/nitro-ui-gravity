import type { Screen } from "types/Screen";

type ScreenSettings = {
  emoji: string;
  label: string;
  /** Whether a drop throws the screen into the air before it falls. A board of pegs would rather pour. */
  shouldToss: boolean;
  /** Whether a drop stops every piece's spin, so a tower stands until something knocks it. */
  shouldSteady: boolean;
  /** Whether a drop opens the edge facing the other phone, so pieces are thrown across. */
  canThrow: boolean;
};

// In the switcher's order.
export const SCREENS: Record<Screen, ScreenSettings> = {
  HOME: {
    emoji: "🏠",
    label: "Home",
    shouldToss: true,
    shouldSteady: false,
    canThrow: false,
  },
  SETTINGS: {
    emoji: "⚙️",
    label: "Settings",
    shouldToss: true,
    shouldSteady: false,
    canThrow: false,
  },
  BOARD: {
    emoji: "🎱",
    label: "Board",
    shouldToss: false,
    shouldSteady: false,
    canThrow: false,
  },
  TOWER: {
    emoji: "🎯",
    label: "Tower",
    shouldToss: false,
    shouldSteady: true,
    canThrow: false,
  },
  THROW: {
    emoji: "🤾",
    label: "Throw",
    shouldToss: false,
    shouldSteady: false,
    canThrow: true,
  },
};

export const SCREEN_ORDER: Screen[] = [
  "HOME",
  "SETTINGS",
  "BOARD",
  "TOWER",
  "THROW",
];
