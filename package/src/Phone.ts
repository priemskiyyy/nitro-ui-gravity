/** Another phone linked in a group. */
export type Phone = {
  /** How the group knows the phone: new each time it joins, so the same phone has a new id after the app restarts. */
  id: string;
  /** The phone's name, as its platform tells it. */
  name: string;
};
