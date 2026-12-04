import { type HybridObject, iOS } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";

/**
 * Views falling under physics, from the moment they're dropped until they're restored.
 *
 * What pulls them is the phone's gravity plus the phone's own motion, so tilting the phone slides the pile around,
 * and shaking it throws the views about like things in a box. A finger can grab a falling view, drag it and throw
 * it, and the phone taps back when views land hard.
 *
 * A fall keeps itself alive until it's restored, so its views are never left lying where they fell.
 */
@iOS({ language: "swift", implementation: { className: "HybridFall" } })
export declare class Fall extends HybridObject {
  /**
   * Drops more views into this fall. They fall from where they are, land on the views already down, and fly back
   * with them when the fall is restored.
   *
   * @throws As `Gravity.drop` does, if a view is in another window, or if the fall is being restored.
   */
  add(views: View[]): void;

  /**
   * Pushes every view away from a point in the window, in points: those near it at 14 metres a second, and those
   * 250 points away at half that. Once the fall is being restored, it does nothing.
   *
   * @throws If the point isn't finite.
   */
  blast(x: number, y: number): void;

  /**
   * Sets how strongly gravity pulls, as a share of its usual strength: 0 lets the views float, 0.17 is the Moon's,
   * and 1 is where every fall starts. Shaking the phone still throws views about without gravity.
   *
   * @throws If the scale is negative or not finite.
   */
  setGravityScale(scale: number): void;

  /**
   * Sets the share of its speed a view keeps when it bounces, from 0 to 1. Every fall starts at 0.25.
   *
   * @throws If the bounciness is outside 0 to 1.
   */
  setBounciness(bounciness: number): void;

  /**
   * Flies the views back to where they fell from, and resolves once they're there. After that the fall is over,
   * and its views can be dropped again. Restoring a fall that's already back or on its way does nothing more.
   */
  restore(): Promise<void>;
}

export * from "#nitro/Fall";
