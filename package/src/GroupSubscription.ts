/** Listens to a group until it's removed. */
export type GroupSubscription = {
  /** Stops calling the listener. A change or message already on its way may still reach it. */
  remove: () => void;
};
