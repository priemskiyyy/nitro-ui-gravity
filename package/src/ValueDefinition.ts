import type { Json } from "./Json";

/**
 * One value a group's phones share: what it holds until a phone sets it, and how to read it from what another phone
 * sent, which can be any JSON at all, from an older or newer app. The value's type comes from these.
 *
 * @example
 * ```ts
 * const holder: ValueDefinition<string> = {
 *   initial: "",
 *   parse: (data) => (typeof data === "string" ? data : undefined),
 * };
 * ```
 */
export type ValueDefinition<TValue extends Json> = {
  initial: TValue;
  /** The value in `data`, or undefined if it isn't one, which leaves the value as it is. */
  parse: (data: Json) => TValue | undefined;
};
