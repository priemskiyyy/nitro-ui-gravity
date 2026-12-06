import type { Json } from "./Json";

/** A value, set on some phone: its name, the value, and when and where it was set. */
export type ValueMessage = ["VALUE", string, Json, number, string];

/** A publication on a channel: the channel's name and the data. */
export type PublicationMessage = ["PUBLICATION", string, Json];

/** What phones in a group send each other, as JSON. */
export type WireMessage = ValueMessage | PublicationMessage;

const isList = (value: unknown): value is unknown[] => Array.isArray(value);

/** Whether `value` is JSON, as whatever `JSON.parse` gives is. */
const isJson = (value: unknown): value is Json => {
  if (
    value === null ||
    ["boolean", "number", "string"].includes(typeof value)
  ) {
    return true;
  }
  if (isList(value)) {
    return value.every(isJson);
  }
  return typeof value === "object" && Object.values(value).every(isJson);
};

/** The message in `text`, or null if it isn't one: from a newer app, say, or not from this layer at all. */
export const parseMessage = (text: string): WireMessage | null => {
  let message: unknown;
  try {
    message = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isList(message)) {
    return null;
  }
  const [kind, name] = message;
  if (typeof name !== "string") {
    return null;
  }
  const [, , value, clock, writer] = message;
  if (!isJson(value)) {
    return null;
  }
  if (kind === "PUBLICATION" && message.length === 3) {
    return ["PUBLICATION", name, value];
  }
  if (
    kind === "VALUE" &&
    message.length === 5 &&
    typeof clock === "number" &&
    typeof writer === "string"
  ) {
    return ["VALUE", name, value, clock, writer];
  }
  return null;
};
