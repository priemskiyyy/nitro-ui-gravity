import type { Placement } from "types/Placement";

/** A card on the throw screen: one of the home screen's widgets, at a place and width the same on both phones. */
export type ThrowCard =
  | { type: "WEATHER"; id: string; placement: Placement }
  | { type: "MUSIC"; id: string; placement: Placement }
  | { type: "NOTIFICATION"; id: string; placement: Placement }
  | {
      type: "APP_ICON";
      id: string;
      emoji: string;
      label: string;
      colors: [string, string];
      placement: Placement;
    };
