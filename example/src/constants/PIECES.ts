import type { Piece } from "types/Piece";

// In reading order. Rows wrap, so the order decides which pieces share a row.
export const PIECES: Piece[] = [
  {
    type: "CARD",
    id: "rapier",
    title: "Rapier 2D",
    detail: "Real physics, in Rust",
    colors: ["#ff7a59", "#ff3d77"],
  },
  {
    type: "TILE",
    id: "rust",
    emoji: "🦀",
    label: "Rust",
    colors: ["#fb923c", "#c2410c"],
  },
  {
    type: "TILE",
    id: "nitro",
    emoji: "⚡️",
    label: "Nitro",
    colors: ["#a78bfa", "#6d28d9"],
  },
  {
    type: "TILE",
    id: "uikit",
    emoji: "🍎",
    label: "UIKit",
    colors: ["#38bdf8", "#0369a1"],
  },
  {
    type: "TILE",
    id: "react",
    emoji: "⚛️",
    label: "React",
    colors: ["#22d3ee", "#0e7490"],
  },
  { type: "COUNTER", id: "counter" },
  { type: "CHIP", id: "hz", label: "120 Hz" },
  {
    type: "TILE",
    id: "taffy",
    emoji: "🍬",
    label: "Taffy",
    colors: ["#f472b6", "#be185d"],
  },
  {
    type: "TILE",
    id: "yoga",
    emoji: "🧘",
    label: "Yoga",
    colors: ["#a3e635", "#4d7c0f"],
  },
  {
    type: "TILE",
    id: "gravity",
    emoji: "🌍",
    label: "Gravity",
    colors: ["#34d399", "#047857"],
  },
  {
    type: "TILE",
    id: "motion",
    emoji: "📱",
    label: "Motion",
    colors: ["#fbbf24", "#b45309"],
  },
  {
    type: "CARD",
    id: "nitro-ui",
    title: "NitroUI",
    detail: "Moved by transforms, not layout",
    colors: ["#6366f1", "#7c3aed"],
  },
  { type: "CHIP", id: "tilt", label: "Tilt to steer" },
  { type: "CHIP", id: "shake", label: "Shake again to put back" },
];
