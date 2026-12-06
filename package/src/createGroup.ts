import { Gravity } from "./Gravity.nitro";
import type { Group } from "./Group.nitro";
import type { GroupSubscription } from "./GroupSubscription";
import type { Phone } from "./Phone";
import { createObservable } from "./createObservable";
import type { Json } from "./Json";
import type { PhoneGroup } from "./PhoneGroup";
import type { SharedValue } from "./SharedValue";
import type { ValueDefinition } from "./ValueDefinition";
import { parseMessage, type WireMessage } from "./wire";

/** When and where a value was last set: a Lamport clock, and the setting phone's id to break ties. */
type Stamp = { clock: number; writer: string };

/** What a value holds once a phone has set it, and when and where it was set. */
type Written<TValue> = { value: TValue; stamp: Stamp };

const NO_PHONES: Phone[] = [];

/** Whether a value stamped `stamp` is newer than one stamped `other`, the same way on every phone. */
const isNewer = (stamp: Stamp, other: Stamp) =>
  stamp.clock > other.clock ||
  (stamp.clock === other.clock && stamp.writer > other.writer);

/**
 * A group of phones on the same Wi-Fi named `name`, sharing the values `definitions` describe, which also give each
 * value's type. It's created apart from joining, so values can be read, set and rendered before any phone is found,
 * and nothing asks for the network until the app calls `join`.
 *
 * @example
 * ```ts
 * const table = createGroup("table", {
 *   holder: { initial: "", parse: (data) => (typeof data === "string" ? data : undefined) },
 * });
 * table.join();
 * table.value("holder").set(table.id.get());
 * ```
 *
 * @throws From `join`, if `name` isn't 1 to 20 letters, digits and dashes.
 */
export const createGroup = <TValues extends Record<string, Json>>(
  name: string,
  definitions: { [TName in keyof TValues]: ValueDefinition<TValues[TName]> }
): PhoneGroup<TValues> => {
  const native = createObservable<Group | null>(null);
  const id = createObservable("");
  const phones = createObservable(NO_PHONES);
  const channels = new Map<string, Set<(data: Json, from: string) => void>>();
  /** The values set on any phone. A value never set isn't here, and holds its initial value. */
  const written: { [TName in keyof TValues]?: Written<TValues[TName]> } = {};
  const watchers = new Map<string, Set<() => void>>();
  const subscribers = new Map<string, (listener: () => void) => () => void>();
  let clock = 0;
  let subscriptions: GroupSubscription[] = [];

  const isName = (key: string): key is keyof TValues & string =>
    Object.hasOwn(definitions, key);

  const send = (message: WireMessage) => {
    native.observable.get()?.send(JSON.stringify(message));
  };

  const read = <TName extends keyof TValues & string>(
    key: TName
  ): TValues[TName] => {
    const value = written[key];
    return value === undefined ? definitions[key].initial : value.value;
  };

  const write = <TName extends keyof TValues & string>(
    key: TName,
    value: TValues[TName],
    stamp: Stamp
  ) => {
    const isChanged = !Object.is(read(key), value);
    written[key] = { value, stamp };
    if (!isChanged) {
      return;
    }
    for (const watcher of [...(watchers.get(key) ?? [])]) {
      watcher();
    }
  };

  /** Sends the value `key` to the other phones, if it has been set anywhere. */
  const share = (key: keyof TValues & string) => {
    const value = written[key];
    if (value !== undefined) {
      send(["VALUE", key, value.value, value.stamp.clock, value.stamp.writer]);
    }
  };

  /** The subscribe function of the value `key`: the same one each time, so React keeps one subscription. */
  const subscriberOf = (key: string) => {
    const existing = subscribers.get(key);
    if (existing !== undefined) {
      return existing;
    }
    const subscribe = (listener: () => void) => {
      const listeners = watchers.get(key) ?? new Set();
      listeners.add(listener);
      watchers.set(key, listeners);
      return () => {
        listeners.delete(listener);
      };
    };
    subscribers.set(key, subscribe);
    return subscribe;
  };

  const value = <TName extends keyof TValues & string>(
    key: TName
  ): SharedValue<TValues[TName]> => ({
    get: () => read(key),
    subscribe: subscriberOf(key),
    set: (next) => {
      clock += 1;
      write(key, next, { clock, writer: id.observable.get() });
      share(key);
    },
  });

  /** The value `key` in what another phone sent, or undefined if it isn't one. */
  const parseValue = <TName extends keyof TValues & string>(
    key: TName,
    data: Json
  ): TValues[TName] | undefined => definitions[key].parse(data);

  const receive = (text: string, from: string) => {
    const message = parseMessage(text);
    if (message === null) {
      return;
    }
    if (message[0] === "PUBLICATION") {
      const [, channel, data] = message;
      for (const listener of [...(channels.get(channel) ?? [])]) {
        listener(data, from);
      }
      return;
    }
    const [, key, data, theirClock, writer] = message;
    clock = Math.max(clock, theirClock);
    if (!isName(key)) {
      return;
    }
    const theirs = { clock: theirClock, writer };
    const ours = written[key];
    const parsed = parseValue(key, data);
    if (
      parsed === undefined ||
      (ours !== undefined && !isNewer(theirs, ours.stamp))
    ) {
      return;
    }
    write(key, parsed, theirs);
  };

  /** Takes the phones linked now, and brings any phone new among them up to date. */
  const relink = (linked: Phone[]) => {
    const known = new Set(phones.observable.get().map((phone) => phone.id));
    phones.set(linked);
    if (linked.every((phone) => known.has(phone.id))) {
      return;
    }
    for (const key of Object.keys(written)) {
      if (isName(key)) {
        share(key);
      }
    }
  };

  const join = () => {
    if (native.observable.get() !== null) {
      return;
    }
    const group = Gravity.join(name);
    const ownId = group.getId();
    // Values set before joining were set here, before this phone had an id.
    for (const key of Object.keys(written)) {
      const value = isName(key) ? written[key] : undefined;
      if (isName(key) && value !== undefined && value.stamp.writer === "") {
        write(key, value.value, { ...value.stamp, writer: ownId });
      }
    }
    subscriptions = [
      group.addOnChangeListener(relink),
      group.addOnMessageListener(receive),
    ];
    native.set(group);
    id.set(ownId);
  };

  const leave = () => {
    const group = native.observable.get();
    if (group === null) {
      return;
    }
    for (const subscription of subscriptions) {
      subscription.remove();
    }
    subscriptions = [];
    group.close();
    native.set(null);
    id.set("");
    phones.set(NO_PHONES);
  };

  return {
    name,
    join,
    leave,
    id: id.observable,
    phones: phones.observable,
    native: native.observable,
    value,
    publish: (channel, data) => {
      send(["PUBLICATION", channel, data]);
    },
    subscribe: (channel, listener) => {
      const listeners = channels.get(channel) ?? new Set();
      listeners.add(listener);
      channels.set(channel, listeners);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
