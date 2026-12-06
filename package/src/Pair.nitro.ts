import { Android, type HybridObject, iOS } from "nitro-core";

import type { PairSubscription } from "./PairSubscription";

/**
 * A link to another phone running the same app on the same Wi-Fi, which a fall throws views to and catches them from.
 * The phones find each other and connect directly, without a server or an account: each says it's there with
 * Bonjour, looks for the other, and connects to it. A dropped link is picked up again whenever the other phone is
 * back, until the pair is closed.
 *
 * On iOS, the first pair asks for access to the local network, and the app's Info.plist must list
 * `_nitrogravity._tcp` among its `NSBonjourServices`. Wi-Fi that keeps devices from seeing each other, as many office
 * networks do, keeps the phones apart too.
 */
@iOS({ language: "swift", implementation: { className: "HybridPair" } })
@Android({ language: "kotlin", implementation: { className: "HybridPair" } })
export declare class Pair extends HybridObject {
  /** The other phone's name, as its platform tells it, or "" while no phone is linked. */
  getPartnerName(): string;

  /** Calls `listener` with the other phone's name whenever one links, and with "" whenever it leaves. */
  addOnChangeListener(
    listener: (partnerName: string) => void
  ): PairSubscription;

  /** Stops looking for the other phone and drops the link. A fall throwing through the pair keeps its views in. */
  close(): void;
}

export * from "#nitro/Pair";
