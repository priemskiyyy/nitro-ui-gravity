import { useEffect, useEffectEvent, useRef, useState } from "react";
import { type Fall, Gravity } from "nitro-ui-gravity";
import type { ViewRef } from "nitro-ui-renderer";

import { assertUnreachable } from "utils/assertUnreachable";

type Pile =
  { type: "STILL" } | { type: "FALLING"; fall: Fall } | { type: "RESTORING" };

export type PileStatus = Pile["type"];

/**
 * The views registered with `register` drop when the phone is shaken or `toggle` is called, and fly back the next
 * time. While they fly back, toggling does nothing.
 */
export const usePile = () => {
  const views = useRef(new Map<string, ViewRef>());
  const [pile, setPile] = useState<Pile>({ type: "STILL" });

  const toggle = () => {
    if (pile.type === "STILL") {
      setPile({
        type: "FALLING",
        fall: Gravity.drop([...views.current.values()]),
      });
      return;
    }
    if (pile.type === "FALLING") {
      setPile({ type: "RESTORING" });
      pile.fall.restore().then(
        () => {
          setPile({ type: "STILL" });
        },
        (error: unknown) => {
          console.error(error);
        }
      );
      return;
    }
    if (pile.type === "RESTORING") {
      return;
    }
    assertUnreachable(pile);
  };

  const handleShake = useEffectEvent(toggle);

  useEffect(() => {
    const subscription = Gravity.addOnShakeListener(handleShake);
    return () => {
      subscription.remove();
    };
  }, []);

  /** A ref for the view of the piece `id`, which keeps it in the pile while it's mounted. */
  const register = (id: string) => (view: ViewRef | null) => {
    if (view === null) {
      return undefined;
    }
    views.current.set(id, view);
    return () => {
      views.current.delete(id);
    };
  };

  return { status: pile.type, register, toggle };
};
