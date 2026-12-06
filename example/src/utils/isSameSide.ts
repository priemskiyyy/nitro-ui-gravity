import type { Side } from "types/Side";

export const isSameSide = (side: Side, other: Side) =>
  side.phone === other.phone && side.edge === other.edge;
