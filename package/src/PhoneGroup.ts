import type { Group } from "./Group.nitro";
import type { Json } from "./Json";
import type { ObservableValue } from "./ObservableValue";
import type { Phone } from "./Phone";
import type { SharedValue } from "./SharedValue";

/**
 * The phones on the same Wi-Fi in a group of one name, from this phone's side: who's linked, the values they all
 * share, and channels to publish on. Nothing touches the network until `join`.
 */
export type PhoneGroup<TValues extends Record<string, Json>> = {
  /** The group's name: phones link to phones in groups of the same name. */
  name: string;
  /** Starts looking for the other phones, unless it's looking already. On iOS, the first time asks to. */
  join: () => void;
  /** Stops looking for the other phones and drops the links. The values keep what they hold. */
  leave: () => void;
  /** This phone's id while it's in the group, as the others know it, or "" before it joins. */
  id: ObservableValue<string>;
  /** The other phones linked now. */
  phones: ObservableValue<Phone[]>;
  /** The native group while this phone is in it, for `Fall.openEdge`, or null. */
  native: ObservableValue<Group | null>;
  /** The value `name` that every phone in the group shares. */
  value: <TName extends keyof TValues & string>(
    name: TName
  ) => SharedValue<TValues[TName]>;
  /**
   * Sends `data` on `channel` to every other phone linked now. A phone that links later doesn't get it, and nothing
   * is sent before `join`.
   */
  publish: (channel: string, data: Json) => void;
  /** Calls `listener` with what other phones publish on `channel`, and who sent it, until the returned stop is called. */
  subscribe: (
    channel: string,
    listener: (data: Json, from: string) => void
  ) => () => void;
};
