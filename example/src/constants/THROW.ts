import type { Edge } from "nitro-ui-gravity";

import type { ThrowCard } from "types/ThrowCard";

/** How far apart two screens are where they meet, in centimetres: both phones' bezels and a little air. */
export const SCREEN_GAP = 1.5;

/**
 * How far right of its place a phone without the cards lays each one out, in points: off the screen to the left,
 * past any phone's width, so when an edge opens the cards start on another phone.
 */
export const AWAY_OFFSET = -600;

/** The edges, in the order the core numbers them. */
export const EDGES: Edge[] = ["LEFT", "RIGHT", "TOP", "BOTTOM"];

/** The edge that faces each edge on the phone beside, above or below. */
export const FACING: Record<Edge, Edge> = {
  LEFT: "RIGHT",
  RIGHT: "LEFT",
  TOP: "BOTTOM",
  BOTTOM: "TOP",
};

/** The channel a phone tells the others on that it's bringing everything home, so they all do. */
export const REWIND_CHANNEL = "throw:rewind";

/**
 * The cards, from the top of the screen's content down, below the title, what to do next and the button to deal. Fixed widths, narrower than any phone, give each card the
 * same size on every phone, so it doesn't grow or shrink as it crosses. Every phone lists them in the same order,
 * which is how a throw names a card.
 */
export const THROW_CARDS: ThrowCard[] = [
  {
    type: "WEATHER",
    id: "throw-weather",
    placement: { left: 16, top: 160, width: 170 },
  },
  {
    type: "MUSIC",
    id: "throw-music",
    placement: { left: 198, top: 160, width: 170 },
  },
  {
    type: "NOTIFICATION",
    id: "throw-notification",
    placement: { left: 16, top: 326, width: 352 },
  },
  {
    type: "APP_ICON",
    id: "throw-camera",
    emoji: "📸",
    label: "Camera",
    colors: ["#5ef0a0", "#18c6c0"],
    placement: { left: 16, top: 414, width: 80 },
  },
  {
    type: "APP_ICON",
    id: "throw-tunes",
    emoji: "🎧",
    label: "Music",
    colors: ["#ff8fb1", "#ffb347"],
    placement: { left: 108, top: 414, width: 80 },
  },
  {
    type: "APP_ICON",
    id: "throw-maps",
    emoji: "🗺️",
    label: "Maps",
    colors: ["#6ec3ff", "#2f80ed"],
    placement: { left: 200, top: 414, width: 80 },
  },
  {
    type: "APP_ICON",
    id: "throw-games",
    emoji: "🎮",
    label: "Games",
    colors: ["#c29bff", "#ff8ad8"],
    placement: { left: 292, top: 414, width: 80 },
  },
];
