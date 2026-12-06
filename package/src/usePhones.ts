import { useSyncExternalStore } from "react";

import type { ObservableValue } from "./ObservableValue";
import type { Phone } from "./Phone";

/**
 * The other phones linked in `group` now, re-rendering as they come and go.
 *
 * @example
 * ```tsx
 * const phones = usePhones(table);
 *
 * return <Text>{phones.length} other phones</Text>;
 * ```
 */
export const usePhones = (group: { phones: ObservableValue<Phone[]> }) =>
  useSyncExternalStore(group.phones.subscribe, group.phones.get);
