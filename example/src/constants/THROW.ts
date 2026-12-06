import { Platform } from "nitro-ui-core";
import type { Edge } from "nitro-ui-gravity";

import type { ThrowCard } from "types/ThrowCard";

/**
 * The edge this phone throws through. The iPhone stands on the Galaxy's left, so the iPhone throws off its right edge
 * and the Galaxy off its left.
 */
export const THROW_EDGE: Edge = Platform.select({
  ios: "RIGHT",
  android: "LEFT",
});

/** Whether this phone starts with the cards: the iPhone does, and the Galaxy waits for them. */
export const hasCardsFirst = Platform.OS === "ios";

/** How far apart the two screens are where they meet, in centimetres: both phones' bezels and a little air. */
export const SCREEN_GAP = 1.5;

/** Which way out through each edge is, along x. */
const OUTWARD: Record<Edge, number> = { LEFT: -1, RIGHT: 1 };

/**
 * How far a phone waiting for the cards lays them out, in points: beyond its open edge, past any screen's width, so
 * the fall starts them on the other phone.
 */
export const WAITING_OFFSET = hasCardsFirst ? 0 : OUTWARD[THROW_EDGE] * 600;

/**
 * The cards, from the top of the screen's content down. Fixed widths, narrower than either phone, give each card the
 * same size on both, so it doesn't grow or shrink as it crosses. Both phones list them in the same order, which is
 * how a throw names a card.
 */
export const THROW_CARDS: ThrowCard[] = [
  {
    type: "WEATHER",
    id: "throw-weather",
    placement: { left: 16, top: 96, width: 170 },
  },
  {
    type: "MUSIC",
    id: "throw-music",
    placement: { left: 198, top: 96, width: 170 },
  },
  {
    type: "NOTIFICATION",
    id: "throw-notification",
    placement: { left: 16, top: 262, width: 352 },
  },
  {
    type: "APP_ICON",
    id: "throw-camera",
    emoji: "📸",
    label: "Camera",
    colors: ["#5ef0a0", "#18c6c0"],
    placement: { left: 16, top: 350, width: 80 },
  },
  {
    type: "APP_ICON",
    id: "throw-tunes",
    emoji: "🎧",
    label: "Music",
    colors: ["#ff8fb1", "#ffb347"],
    placement: { left: 108, top: 350, width: 80 },
  },
  {
    type: "APP_ICON",
    id: "throw-maps",
    emoji: "🗺️",
    label: "Maps",
    colors: ["#6ec3ff", "#2f80ed"],
    placement: { left: 200, top: 350, width: 80 },
  },
  {
    type: "APP_ICON",
    id: "throw-games",
    emoji: "🎮",
    label: "Games",
    colors: ["#c29bff", "#ff8ad8"],
    placement: { left: 292, top: 350, width: 80 },
  },
];
