/**
 * How an edge's handle shows: `IDLE` with nothing on it, `PICKED` tapped here and waiting for the facing edge on
 * another phone, `READY` to join an edge tapped on another phone, or `JOINED` to an edge on another phone.
 */
export type HandleState = "IDLE" | "PICKED" | "READY" | "JOINED";
