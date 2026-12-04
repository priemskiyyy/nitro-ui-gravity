import { useEffect, useEffectEvent, useRef, useState } from "react";
import { type Fall, Gravity } from "nitro-ui-gravity";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { MODES } from "constants/MODES";
import type { Mode } from "types/Mode";
import { assertUnreachable } from "utils/assertUnreachable";

type Pile =
  { type: "STILL" } | { type: "FALLING"; fall: Fall } | { type: "RESTORING" };

export type PileStatus = Pile["type"];

/** The most showers of confetti at once: a hundred emoji on top of the screen's own views. */
const MAX_SHOWERS = 5;

const applyMode = (fall: Fall, mode: Mode) => {
  fall.setGravityScale(MODES[mode].gravityScale);
  fall.setBounciness(MODES[mode].bounciness);
};

/**
 * Every view registered with `register` falls together: when the phone is shaken, `toggle` is called, or something
 * blasts. Once they're down, shaking throws them about, and `toggle` flies them back. Showers of confetti join the
 * same fall, and go away once it's restored.
 */
export const usePile = () => {
  const views = useRef(new Map<string, NativeView>());
  /** The views in the fall now, to tell a shower's views from them. */
  const falling = useRef(new Set<NativeView>());
  const [pile, setPile] = useState<Pile>({ type: "STILL" });
  const [mode, setMode] = useState<Mode>("EARTH");
  const [showers, setShowers] = useState(0);

  const drop = (): Fall => {
    const all = [...views.current.values()];
    const fall = Gravity.drop(all);
    applyMode(fall, mode);
    falling.current = new Set(all);
    setPile({ type: "FALLING", fall });
    return fall;
  };

  const restore = (fall: Fall) => {
    setPile({ type: "RESTORING" });
    fall.restore().then(
      () => {
        falling.current = new Set();
        setShowers(0);
        setPile({ type: "STILL" });
      },
      (error: unknown) => {
        console.error(error);
      }
    );
  };

  const toggle = () => {
    if (pile.type === "STILL") {
      drop();
      return;
    }
    if (pile.type === "FALLING") {
      restore(pile.fall);
      return;
    }
    if (pile.type === "RESTORING") {
      return;
    }
    assertUnreachable(pile);
  };

  /** Blasts everything away from `(x, y)`, in the window's coordinates, dropping it first if it's still up. */
  const blast = (x: number, y: number) => {
    if (pile.type === "STILL") {
      drop().blast(x, y);
      return;
    }
    if (pile.type === "FALLING") {
      pile.fall.blast(x, y);
      return;
    }
    if (pile.type === "RESTORING") {
      return;
    }
    assertUnreachable(pile);
  };

  const cycleMode = () => {
    const next = MODES[mode].next;
    setMode(next);
    if (pile.type === "FALLING") {
      applyMode(pile.fall, next);
    }
  };

  const rain = () => {
    if (pile.type === "RESTORING" || showers >= MAX_SHOWERS) {
      return;
    }
    setShowers(showers + 1);
  };

  // A shower's views exist only once React has drawn them, so they join the fall from an effect.
  const handleShower = useEffectEvent(() => {
    if (pile.type === "STILL") {
      drop();
      return;
    }
    if (pile.type === "FALLING") {
      const newcomers = [...views.current.values()].filter(
        (view) => !falling.current.has(view)
      );
      if (newcomers.length === 0) {
        return;
      }
      pile.fall.add(newcomers);
      for (const view of newcomers) {
        falling.current.add(view);
      }
      return;
    }
    if (pile.type === "RESTORING") {
      return;
    }
    assertUnreachable(pile);
  });

  useEffect(() => {
    if (showers > 0) {
      handleShower();
    }
  }, [showers]);

  // Shaking drops everything. Once it's down, a shake throws it about instead, which the fall does by itself.
  const handleShake = useEffectEvent(() => {
    if (pile.type === "STILL") {
      drop();
    }
  });

  useEffect(() => {
    const subscription = Gravity.addOnShakeListener(handleShake);
    return () => {
      subscription.remove();
    };
  }, []);

  /** A ref for the view of the piece `id`, which keeps it in the pile while it's mounted. */
  const register = (id: string) => (view: NativeView | null) => {
    if (view === null) {
      return undefined;
    }
    views.current.set(id, view);
    return () => {
      views.current.delete(id);
    };
  };

  return {
    status: pile.type,
    mode,
    showers,
    register,
    toggle,
    blast,
    cycleMode,
    rain,
  };
};
