import type { View as NativeView } from "nitro-ui-renderer/hybrids";

/** The centre of `view` where it's drawn now, in the window's coordinates. */
export const centreOf = (view: NativeView): { x: number; y: number } => {
  const frame = view.getFrameInWindow();
  return { x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 };
};
