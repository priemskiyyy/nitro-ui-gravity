import { Android, type HybridObject, iOS } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";

import type { Fall } from "./Fall.nitro";
import type { ShakeSubscription } from "./ShakeSubscription";

/** Drops NitroUI views under real physics, and tells when the phone is shaken. */
@iOS({ language: "swift", implementation: { className: "HybridGravity" } })
@Android({ language: "kotlin", implementation: { className: "HybridGravity" } })
export declare class Gravity extends HybridObject {
  /**
   * Lets `views` fall from where they are, bouncing off each other and the screen's edges, until the returned
   * fall restores them. Each view keeps working while it falls: a button still takes taps.
   *
   * The views move by their transforms, so NitroUI's layout never sees it. A view's own transform, such as a
   * scale, is kept and moves with it. For views to fall in front of everything else and nowhere get clipped,
   * give them one parent that covers the screen.
   *
   * Throws if `views` is empty, if a view appears twice, isn't on screen, has no size, or is already falling.
   */
  static drop(views: View[]): Fall;

  /**
   * Calls `listener` each time the phone is shaken, until the subscription is removed. Simulators have no
   * motion sensors, so there a listener is never called.
   */
  static addOnShakeListener(listener: () => void): ShakeSubscription;
}

export * from "#nitro/Gravity";
