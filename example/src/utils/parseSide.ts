import type { Json } from "nitro-ui-gravity";

import { EDGES } from "constants/THROW";
import type { Side } from "types/Side";

/** The side in what another phone sent, or undefined if it isn't one. */
export const parseSide = (data: Json): Side | undefined => {
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return undefined;
  }
  const { phone, edge } = data;
  const known = EDGES.find((each) => each === edge);
  if (typeof phone !== "string" || known === undefined) {
    return undefined;
  }
  return { phone, edge: known };
};
