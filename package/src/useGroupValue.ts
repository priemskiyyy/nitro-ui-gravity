import { useSyncExternalStore } from "react";

import type { SharedValue } from "./SharedValue";

/**
 * A value every phone in a group shares, and its setter, like `useState` across phones: setting it here re-renders
 * this phone and every other one that reads it.
 *
 * @example
 * ```tsx
 * const [holder, setHolder] = useGroupValue(table.value("holder"));
 *
 * return <Button title="Deal here" onPress={() => setHolder(table.id.get())} />;
 * ```
 */
export const useGroupValue = <TValue>(value: SharedValue<TValue>) =>
  [useSyncExternalStore(value.subscribe, value.get), value.set] as const;
