import { useSyncExternalStore } from "react";

import type { ObservableValue } from "./ObservableValue";

/** This phone's id in `group`, or "" before it joins, re-rendering as it joins and leaves. */
export const useGroupId = (group: { id: ObservableValue<string> }) =>
  useSyncExternalStore(group.id.subscribe, group.id.get);
