/** Listens for the other phone coming and going until it's removed. */
export type PairSubscription = {
  /** Stops calling the listener. A change already being reported may still reach it. */
  remove: () => void;
};
