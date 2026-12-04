import { type HybridObject, iOS } from "nitro-core";

/**
 * Views falling under physics, from the moment they're dropped until they're restored. Gravity follows the
 * phone, so tilting it slides the pile around.
 *
 * A fall keeps itself alive until it's restored, so its views are never left lying where they fell.
 */
@iOS({ language: "swift", implementation: { className: "HybridFall" } })
export declare class Fall extends HybridObject {
  /**
   * Flies the views back to where they fell from, and resolves once they're there. After that the fall is over,
   * and its views can be dropped again. Restoring a fall that's already back or on its way does nothing more.
   */
  restore(): Promise<void>;
}

export * from "#nitro/Fall";
