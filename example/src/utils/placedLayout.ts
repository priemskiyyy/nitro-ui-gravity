import type { Placement } from "types/Placement";

/** A widget's place and width: where `placement` puts it, or `width` of its row, in the row, without one. */
export const placedLayout = (
  placement: Placement | undefined,
  width: `${number}%`
) => {
  if (placement === undefined) {
    return { width };
  }
  return { position: "absolute" as const, ...placement };
};
