import { Android, type HybridObject, iOS } from "nitro-core";
import type { View } from "nitro-ui-renderer/hybrids";

import type { Edge } from "./Edge";
import type { Group } from "./Group.nitro";

/**
 * Views falling under physics, from the moment they're dropped until they're restored.
 *
 * What pulls them is the phone's gravity plus the phone's own motion, so tilting the phone slides the pile around,
 * and shaking it throws the views about like things in a box. A finger can grab a falling view, drag it and throw
 * it, and a finger held still on empty space opens a black hole that every view swirls into until it lifts. A view
 * can hang from a pin, like a shelf from one screw. The phone taps back when views land hard.
 *
 * Each view falls with its own shape: its rectangle with its corners rounded as much as the view's are. A round view
 * rolls like a ball, and a pill-shaped one rocks and rolls on its ends.
 *
 * A fall keeps itself alive until it's restored, so its views are never left lying where they fell.
 */
@iOS({ language: "swift", implementation: { className: "HybridFall" } })
@Android({ language: "kotlin", implementation: { className: "HybridFall" } })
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
   * Pins a view where a point of it is now, as a screw through it there would: the view swings round the pin and
   * hangs from it, still knocked about by everything else, until `unpin`. The point is in the view's own points,
   * from its top-left corner, so 0, 0 is that corner wherever the view has fallen. A view pinned through its centre
   * stays where it is, turning only when something hits it. Pinning a pinned view adds another pin, and a view
   * pinned at two points holds still, like a shelf on two screws.
   *
   * @throws If the view isn't falling here, or the point isn't finite.
   */
  pin(view: View, x: number, y: number): void;

  /**
   * Takes every pin out of a view, and every joint between it and another view, so it falls free. A view without
   * either stays as it is.
   *
   * @throws If the view isn't falling here.
   */
  unpin(view: View): void;

  /**
   * Joins two falling views where a point of the first is now, like a hinge: each swings round it with the other, as
   * links of a chain do, until `unpin` on either. The two no longer collide, so the point can be where they overlap.
   * The point is in the first view's own points, from its top-left corner, as a pin's is. Joined at two points, the
   * views hold together as one.
   *
   * @throws If either view isn't falling here, they're the same view, or the point isn't finite.
   */
  join(view: View, other: View, x: number, y: number): void;

  /**
   * Sets how heavy a view is for its size, as a share of the usual, where every view starts: at 10 it shoves the
   * others aside, like a wrecking ball, and at 0.1 anything knocks it away. It changes what a view does to the others
   * and they to it, but not how fast it falls.
   *
   * @throws If the view isn't falling here, or the density isn't finite and more than 0.
   */
  setDensity(view: View, density: number): void;

  /**
   * Stops every view where it is, without speed or spin. Every view starts a fall with a little spin of its own, so a
   * pile doesn't fall as one block, but a stack laid out to stand, like a tower of blocks, should stand still until
   * something knocks it.
   */
  steady(): void;

  /**
   * Puts a view in a sling where it is now: it stays there, held by its centre, until a finger pulls it back and lets
   * go, and then it flies off the other way, faster the further it was pulled. Let go close to where it sat, it goes
   * back into the sling. While it's in the sling, a band is drawn just behind it, to its centre from either side of
   * it, just past its edges, where a slingshot's forks would be. There's one sling, so a view in it already falls out,
   * and `unpin` takes a view out of it.
   *
   * @throws If the view isn't falling here, or the fall is being restored.
   */
  sling(view: View): void;

  /**
   * Sets how strongly gravity pulls, as a share of its usual strength: 0 lets the views float, 0.17 is the Moon's,
   * and 1 is where every fall starts. Shaking the phone still throws views about without gravity.
   *
   * @throws If the scale is negative, or not finite as a 32-bit float.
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
   * @throws If the scale isn't more than 0 and at most 1 as a 32-bit float.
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
   * Opens the screen's `edge` onto `phone`, the id of a phone in `group`, lying next to this one with its screen `gap`
   * centimetres away and its opposite edge facing this one: its left edge facing this one's right, or its bottom this
   * one's top. A view thrown or slid out through the edge leaves this screen and comes in on that one at the same
   * place along the edge and the same speed, in real centimetres, turned and spinning as it was. A view that phone
   * throws comes in here the same way. While that phone isn't linked, a view that goes out comes straight back in.
   *
   * Each edge can open onto a phone of its own, all in one group, so phones can lie in a row, a stack or a cross. With
   * the bottom open, views fall through it onto the phone below. Along a side edge, phones line up their bottoms, and
   * along the top or the bottom, their middles.
   *
   * Every phone must show the same views, dropped in the same order, as a throw names a view by its place in the
   * fall. A view laid out off the screen when an edge opens is on another phone: it waits, out of the fall, until a
   * phone throws it here. Edges stay open until the fall is restored.
   *
   * @throws If `edge` is open already, `phone` is this phone's own id, `group` isn't the group an earlier edge
   * opened onto, the gap is negative or isn't finite, or the fall is being restored.
   */
  openEdge(edge: Edge, group: Group, phone: string, gap: number): void;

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

  /**
   * Puts the views back as `restore` does, but the way they came: the fall plays backwards, like a tape rewinding,
   * sped up to last at most a second and a half, and then the views settle into place. A fall remembers its last 20
   * seconds of motion, so a view that moved for longer rewinds that far and flies home from there. Resolves, as
   * `restore` does, once the views are home, and rewinding or restoring again returns the same promise.
   */
  rewind(): Promise<void>;
}

export * from "#nitro/Fall";
