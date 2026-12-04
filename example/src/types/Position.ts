import type { LayoutLength } from "nitro-ui-renderer";

/**
 * Where an absolutely placed view goes in a screen that fills the window: its left edge, which can be a share of the
 * screen's width, moved along by `marginLeft`, and its top or its bottom.
 */
export type Position = {
  left: LayoutLength;
  marginLeft?: number;
} & ({ top: number } | { bottom: number });
