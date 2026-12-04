/** One thing on the screen that falls. */
export type Piece =
  | { type: "TAGLINE"; id: string; text: string }
  | { type: "WEATHER"; id: string }
  | { type: "MUSIC"; id: string }
  | { type: "NOTIFICATION"; id: string }
  | {
      type: "APP_ICON";
      id: string;
      emoji: string;
      label: string;
      colors: [string, string];
    }
  | { type: "COUNTER"; id: string }
  | { type: "SWITCH"; id: string; emoji: string }
  | { type: "CHIP"; id: string; label: string }
  | { type: "FRAME_RATE"; id: string };
