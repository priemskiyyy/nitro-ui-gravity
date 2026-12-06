import type { Json } from "nitro-ui-gravity";

import type { Join } from "types/Join";
import { parseSide } from "utils/parseSide";

/** The joins in what another phone sent, or undefined if they aren't joins. */
export const parseJoins = (data: Json): Join[] | undefined => {
  if (!Array.isArray(data)) {
    return undefined;
  }
  const joins: Join[] = [];
  for (const join of data) {
    if (!Array.isArray(join) || join.length !== 2) {
      return undefined;
    }
    const [first, second] = join.map(parseSide);
    if (first === undefined || second === undefined) {
      return undefined;
    }
    joins.push([first, second]);
  }
  return joins;
};
