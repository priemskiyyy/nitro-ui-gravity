import { type HybridObject, iOS } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";

/**
 * Views falling under physics, from the moment they're dropped until they're restored.
 *
 * What pulls them is the phone's gravity plus the phone's own motion, so tilting the phone slides the pile around,
 * and shaking it throws the views about like things in a box. A finger can grab a falling view, drag it and throw
 * it, and a finger held still on empty space opens a black hole that every view swirls into until it lifts. The
 * phone taps back when views land hard.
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
   * Throws every view up into the air, each at its own speed and a little to one side, so they fly apart and tumble
   * into each other on the way down. Right after `Gravity.drop`, it makes the screen burst before it falls.
   */
  toss(): void;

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
   * Sets how fast time passes for the fall, as a share of real time: 0.25 plays it at a quarter of its speed, and 1,
   * where every fall starts, in real time. Knocks sound lower in slow motion, as a slowed recording would.
   *
   * @throws If the scale isn't more than 0 and at most 1.
   */
  setTimeScale(scale: number): void;

  /**
   * Sets how loud views knock when they land hard, from 0 to 1: louder for harder landings, and lower for bigger
   * views. Every fall starts silent. The knocks follow the silent switch, and mix with other apps' audio: if the app
   * hasn't set its audio session's category, the first knock sets it to ambient.
   *
   * @throws If the volume is outside 0 to 1.
   */
  setSoundVolume(volume: number): void;

  /**
   * How many frames a second the fall is drawn at, averaged over the last several: the screen's refresh rate while
   * views move, and about 15 once they all rest. It's 0 before the first frame and once the fall is being restored.
   */
  getFrameRate(): number;

  /**
   * Flies the views back to where they fell from, and resolves once they're there. After that the fall is over,
   * and its views can be dropped again. Restoring a fall that's already back or on its way does nothing more.
   */
  restore(): Promise<void>;
}

export * from "#nitro/Fall";
