import { Android, type HybridObject, iOS } from "nitro-core";

import type { GroupSubscription } from "./GroupSubscription";
import type { Phone } from "./Phone";

/**
 * The phones running the same app on the same Wi-Fi that joined a group of the same name, linked to each other, for
 * falls to throw views across and for the app to send messages between them. The phones find each other and connect
 * directly, without a server or an account: each says it's there with Bonjour, looks for the others, and connects to
 * each. Any number can join, and a phone that leaves and comes back is picked up again, until the group is closed.
 *
 * On iOS, the first group asks for access to the local network, and the app's Info.plist must list
 * `_nitrogravity._tcp` among its `NSBonjourServices`. Wi-Fi that keeps devices from seeing each other, as many office
 * networks do, keeps the phones apart too.
 */
@iOS({ language: "swift", implementation: { className: "HybridGroup" } })
@Android({ language: "kotlin", implementation: { className: "HybridGroup" } })
export declare class Group extends HybridObject {
  /** This phone's id in the group, which the other phones know it by. */
  getId(): string;

  /** The other phones linked now, in no particular order. */
  getPhones(): Phone[];

  /** Calls `listener` with the other phones linked whenever one links or leaves. */
  addOnChangeListener(listener: (phones: Phone[]) => void): GroupSubscription;

  /**
   * Sends `message` to every other phone linked now. A phone that links later doesn't get it.
   *
   * @throws If the message takes more than 1000 bytes in UTF-8.
   */
  send(message: string): void;

  /** Calls `listener` with each message another phone sends, and the id of the phone that sent it. */
  addOnMessageListener(
    listener: (message: string, from: string) => void
  ): GroupSubscription;

  /** Leaves the group: stops looking for the other phones and drops the links. A fall throwing through it keeps its views. */
  close(): void;
}

export * from "#nitro/Group";
