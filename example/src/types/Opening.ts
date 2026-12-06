import type { Edge, Group } from "nitro-ui-gravity";

/** An edge a drop opens onto another phone: the edge, the group the phone is in, its id, and the screens' gap. */
export type Opening = { edge: Edge; group: Group; phone: string; gap: number };
