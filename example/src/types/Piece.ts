/** One thing on the screen that falls when the phone is shaken. */
export type Piece =
  | {
      type: "CARD";
      id: string;
      title: string;
      detail: string;
      colors: [string, string];
    }
  | {
      type: "TILE";
      id: string;
      emoji: string;
      label: string;
      colors: [string, string];
    }
  | { type: "CHIP"; id: string; label: string }
  | { type: "COUNTER"; id: string };
