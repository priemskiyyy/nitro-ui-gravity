import { TapGestureRecognizer } from "nitro-ui-renderer";

/** A recognizer for a view's `gestureRecognizers` that calls `onTap` on each tap. */
export const useTapGesture = (onTap: () => void): TapGestureRecognizer[] => {
  const recognizer = new TapGestureRecognizer();
  recognizer.onTap = onTap;
  return [recognizer];
};
