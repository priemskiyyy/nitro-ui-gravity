import { createRealtimeAdapter } from "@priemskiyyy/simulcast";

import type { Json } from "./Json";
import type { PhoneGroup } from "./PhoneGroup";
import type { PhonePublication } from "./PhonePublication";

export type { PhonePublication } from "./PhonePublication";

/**
 * Describes the phones in `group` as a Simulcast provider: no server, just the phones on the same Wi-Fi. A session
 * joins the group and leaves it when it's disposed. It's `connecting` until another phone links and `connected` while
 * one is, and every channel is `subscribed` at once. Publish with the native connection, which is the group.
 *
 * @example
 * ```ts
 * const realtime = new RealtimeClient({ adapter: phoneGroup(table) });
 * realtime.connect();
 * table.publish("table:rewind", null);
 * ```
 */
export const phoneGroup = <TValues extends Record<string, Json>>(
  group: PhoneGroup<TValues>
) =>
  createRealtimeAdapter<PhoneGroup<TValues>, PhonePublication, null>({
    name: "nitro-ui-gravity",
    connect: (observer) => {
      const report = () => {
        observer.state(
          group.phones.get().length > 0 ? "connected" : "connecting"
        );
      };
      group.join();
      report();
      const stop = group.phones.subscribe(report);

      return {
        native: group,
        subscribe: ({ channel, observer: subscriber }) => {
          const dispose = group.subscribe(channel, (data, from) => {
            subscriber.publication({ data, native: { from } });
          });
          subscriber.state("subscribed");
          return { native: null, dispose };
        },
        dispose: () => {
          stop();
          group.leave();
        },
      };
    },
  });
