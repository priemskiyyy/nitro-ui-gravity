import type { Screen } from "types/Screen";

type ScreenSettings = {
  emoji: string;
  label: string;
  /** Whether a drop throws the screen into the air before it falls. A board of pegs would rather pour. */
  shouldToss: boolean;
};

// In the switcher's order.
export const SCREENS: Record<Screen, ScreenSettings> = {
  HOME: { emoji: "🏠", label: "Home", shouldToss: true },
  SETTINGS: { emoji: "⚙️", label: "Settings", shouldToss: true },
  PLAYGROUND: { emoji: "🎱", label: "Playground", shouldToss: false },
};

export const SCREEN_ORDER: Screen[] = ["HOME", "SETTINGS", "PLAYGROUND"];
