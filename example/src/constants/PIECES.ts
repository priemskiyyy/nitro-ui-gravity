import type { Piece } from "types/Piece";

// In reading order. Rows wrap, so the order decides which pieces share a row.
export const PIECES: Piece[] = [
  {
    type: "TAGLINE",
    id: "tagline",
    text: "Shake · tilt · throw · tap to blast",
  },
  { type: "WEATHER", id: "weather" },
  { type: "MUSIC", id: "music" },
  { type: "NOTIFICATION", id: "notification" },
  {
    type: "APP_ICON",
    id: "camera",
    emoji: "📸",
    label: "Camera",
    colors: ["#5ef0a0", "#18c6c0"],
  },
  {
    type: "APP_ICON",
    id: "tunes",
    emoji: "🎧",
    label: "Music",
    colors: ["#ff8fb1", "#ffb347"],
  },
  {
    type: "APP_ICON",
    id: "maps",
    emoji: "🗺️",
    label: "Maps",
    colors: ["#6ec3ff", "#2f80ed"],
  },
  {
    type: "APP_ICON",
    id: "games",
    emoji: "🎮",
    label: "Games",
    colors: ["#c29bff", "#ff8ad8"],
  },
  { type: "COUNTER", id: "counter" },
  { type: "SWITCH", id: "airplane", emoji: "✈️" },
  { type: "CHIP", id: "rust", label: "🦀 Rust" },
  { type: "CHIP", id: "nitro", label: "⚡️ Nitro" },
  { type: "CHIP", id: "uikit", label: "🍏 UIKit" },
  { type: "CHIP", id: "hz", label: "120 Hz" },
];
