/** Listens for shakes until it's removed. */
export type ShakeSubscription = {
  /** Stops calling the listener. A shake already being reported may still reach it. */
  remove: () => void;
};
