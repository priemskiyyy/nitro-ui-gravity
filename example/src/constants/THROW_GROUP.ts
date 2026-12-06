import { createGroup, type Json } from "nitro-ui-gravity";

import type { Join } from "types/Join";
import type { Side } from "types/Side";
import { parseJoins } from "utils/parseJoins";
import { parseSide } from "utils/parseSide";

const NO_JOINS: Join[] = [];
const NO_PICK: Side | null = null;

const parseHolder = (data: Json) =>
  typeof data === "string" ? data : undefined;

const parsePick = (data: Json) => (data === null ? null : parseSide(data));

/**
 * Every phone on the Throw screen, sharing which one holds the cards (`""` until one deals, which leaves them on the
 * phone with the smallest id), which edges touch, and an edge tapped and waiting for the edge facing it.
 */
export const THROW_GROUP = createGroup("throw", {
  holder: { initial: "", parse: parseHolder },
  joins: { initial: NO_JOINS, parse: parseJoins },
  pick: { initial: NO_PICK, parse: parsePick },
});
