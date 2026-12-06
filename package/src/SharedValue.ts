import type { ObservableValue } from "./ObservableValue";

/**
 * A value every phone in a group holds: Reanimated's shared value, shared between phones instead of threads. Setting
 * it on one phone sets it on all of them. Where two phones set it at about the same time, the same write wins on
 * every phone, and a phone that links later catches up.
 *
 * @example
 * ```ts
 * table.value("holder").set(table.id.get());
 * ```
 */
export type SharedValue<TValue> = ObservableValue<TValue> & {
  /** Sets the value here and on every phone in the group. */
  set: (value: TValue) => void;
};
