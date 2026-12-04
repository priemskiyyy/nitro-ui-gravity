import { useEffect, useEffectEvent, useRef, useState } from "react";
import { type Fall, Gravity } from "nitro-ui-gravity";
import { AnimationCurve, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { MODES } from "constants/MODES";
import type { Mode } from "types/Mode";
import type { Mount, Spot } from "types/Mount";
import { assertUnreachable } from "utils/assertUnreachable";
import { centreOf } from "utils/centreOf";

type Pile =
  | { type: "STILL" }
  /** `isLoose` if the screws were loosened, so screwed pieces hang from them. */
  | { type: "FALLING"; fall: Fall; isLoose: boolean }
  | { type: "RESTORING" };

export type PileStatus = Pile["type"];

/** A piece's view, and how it's held when the pile drops. */
type Piece = { view: NativeView; mount: Mount };

type PileOptions = {
  /** Whether a drop throws everything into the air before it falls. */
  shouldToss: boolean;
};

/** The most showers of confetti at once: a hundred emoji on top of the screen's own views. */
const MAX_SHOWERS = 5;

/** How fast time passes in slow motion, as a share of real time. */
const SLOW_MOTION = 0.25;

/** How long confetti takes to fade away when the screen is put back, in seconds. */
const CONFETTI_FADE = 0.35;

const FREE: Mount = { type: "FREE" };

const applyMode = (fall: Fall, mode: Mode) => {
  fall.setGravityScale(MODES[mode].gravityScale);
  fall.setBounciness(MODES[mode].bounciness);
};

const timeScaleOf = (isSlowMotion: boolean) => (isSlowMotion ? SLOW_MOTION : 1);

const volumeOf = (isSoundOn: boolean) => (isSoundOn ? 1 : 0);

/** Where `mount` holds its view in a fall: nowhere if it lets it fall. */
const spotsOf = (mount: Mount, isLoose: boolean): Spot[] => {
  if (mount.type === "FREE") {
    return [];
  }
  if (mount.type === "PINNED") {
    return mount.spots;
  }
  if (mount.type === "SCREWED") {
    return isLoose ? mount.spots : [];
  }
  return assertUnreachable(mount);
};

/**
 * Every view registered with `register` falls together: when the phone is shaken, `toggle` is called, or something
 * blasts. Once they're down, shaking throws them about, and `toggle` rewinds them home. Pinned pieces hang from their
 * pins, and screwed ones from their screws once the screws are loosened. Showers of confetti join the same fall, and
 * fade away as it's put back.
 */
export const usePile = ({ shouldToss }: PileOptions) => {
  const pieces = useRef(new Map<string, Piece>());
  /** The views in the fall now, to tell a shower's views from them. */
  const falling = useRef(new Set<NativeView>());
  /** The way home, while the pieces are on it. */
  const homecoming = useRef<Promise<void> | null>(null);
  /** The view the confetti falls in, which fades it out. */
  const confettiLayer = useRef<ViewRef>(null);
  const [pile, setPile] = useState<Pile>({ type: "STILL" });
  /** The pieces hanging from a pin or a screw now, by id. */
  const [held, setHeld] = useState(new Set<string>());
  const [mode, setMode] = useState<Mode>("EARTH");
  const [isSlowMotion, setIsSlowMotion] = useState(false);
  const [isSoundOn, setIsSoundOn] = useState(true);
  const [showers, setShowers] = useState(0);

  const drop = (isLoose: boolean): Fall => {
    // Measured before the fall moves anything, so each spot is found on the view as it's laid out.
    const sizes = new Map(
      [...pieces.current].map(([id, piece]) => [
        id,
        piece.view.getFrameInWindow(),
      ])
    );
    const views = [...pieces.current.values()].map((piece) => piece.view);
    const fall = Gravity.drop(views);
    applyMode(fall, mode);
    fall.setTimeScale(timeScaleOf(isSlowMotion));
    fall.setSoundVolume(volumeOf(isSoundOn));
    const hanging = new Set<string>();
    for (const [id, piece] of pieces.current) {
      const spots = spotsOf(piece.mount, isLoose);
      const size = sizes.get(id);
      if (spots.length === 0 || size === undefined) {
        continue;
      }
      for (const spot of spots) {
        const point = spot(size);
        fall.pin(piece.view, point.x, point.y);
      }
      hanging.add(id);
    }
    falling.current = new Set(views);
    setHeld(hanging);
    setPile({ type: "FALLING", fall, isLoose });
    return fall;
  };

  /** Drops everything, thrown into the air first if the screen wants it, with the screws loosened if `isLoose`. */
  const fling = (isLoose: boolean) => {
    const fall = drop(isLoose);
    if (shouldToss) {
      fall.toss();
    }
  };

  const putBack = (fall: Fall): Promise<void> => {
    setPile({ type: "RESTORING" });
    const layer = confettiLayer.current;
    if (layer !== null && showers > 0) {
      layer
        .animate(CONFETTI_FADE, AnimationCurve.EaseOut, () => {
          layer.opacity = 0;
        })
        .startAnimation();
    }
    const way = fall.rewind().then(
      () => {
        falling.current = new Set();
        homecoming.current = null;
        setHeld(new Set());
        setShowers(0);
        setPile({ type: "STILL" });
      },
      (error: unknown) => {
        console.error(error);
      }
    );
    homecoming.current = way;
    return way;
  };

  // The confetti's view shows again only once the confetti in it is gone.
  useEffect(() => {
    if (showers === 0 && confettiLayer.current !== null) {
      confettiLayer.current.opacity = 1;
    }
  }, [showers]);

  const toggle = () => {
    if (pile.type === "STILL") {
      fling(false);
      return;
    }
    if (pile.type === "FALLING") {
      void putBack(pile.fall);
      return;
    }
    if (pile.type === "RESTORING") {
      return;
    }
    assertUnreachable(pile);
  };

  /** Puts everything back if it's down, and resolves once it's all home. */
  const bringHome = (): Promise<void> => {
    if (pile.type === "STILL") {
      return Promise.resolve();
    }
    if (pile.type === "FALLING") {
      return putBack(pile.fall);
    }
    if (pile.type === "RESTORING") {
      return homecoming.current ?? Promise.resolve();
    }
    return assertUnreachable(pile);
  };

  /**
   * Loosens the screws, so screwed pieces are thrown up and swing down to hang from one screw each while the rest
   * fall, or, once anything is down, tightens them: everything goes back.
   */
  const toggleScrews = () => {
    if (pile.type === "STILL") {
      fling(true);
      return;
    }
    if (pile.type === "FALLING") {
      void putBack(pile.fall);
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
      drop(false).blast(x, y);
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

  /** Tapping the piece `id`: if it hangs from a pin or a screw, it comes off, and otherwise everything blasts away. */
  const press = (id: string, view: NativeView) => {
    if (pile.type === "FALLING" && held.has(id)) {
      pile.fall.unpin(view);
      setHeld(new Set([...held].filter((other) => other !== id)));
      return;
    }
    const centre = centreOf(view);
    blast(centre.x, centre.y);
  };

  const cycleMode = () => {
    const next = MODES[mode].next;
    setMode(next);
    if (pile.type === "FALLING") {
      applyMode(pile.fall, next);
    }
  };

  const toggleSlowMotion = () => {
    setIsSlowMotion(!isSlowMotion);
    if (pile.type === "FALLING") {
      pile.fall.setTimeScale(timeScaleOf(!isSlowMotion));
    }
  };

  const toggleSound = () => {
    setIsSoundOn(!isSoundOn);
    if (pile.type === "FALLING") {
      pile.fall.setSoundVolume(volumeOf(!isSoundOn));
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
      fling(false);
      return;
    }
    if (pile.type === "FALLING") {
      const newcomers = [...pieces.current.values()]
        .map((piece) => piece.view)
        .filter((view) => !falling.current.has(view));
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
      fling(false);
    }
  });

  useEffect(() => {
    const subscription = Gravity.addOnShakeListener(handleShake);
    return () => {
      subscription.remove();
    };
  }, []);

  /** A ref for the view of the piece `id`, which keeps it in the pile while it's mounted, held by `mount`. */
  const register =
    (id: string, mount: Mount = FREE) =>
    (view: NativeView | null) => {
      if (view === null) {
        return undefined;
      }
      pieces.current.set(id, { view, mount });
      return () => {
        pieces.current.delete(id);
      };
    };

  return {
    status: pile.type,
    fall: pile.type === "FALLING" ? pile.fall : null,
    /** Whether the screws are out, with the screwed pieces hanging or fallen. */
    isLoose: pile.type === "FALLING" && pile.isLoose,
    mode,
    isSlowMotion,
    isSoundOn,
    showers,
    confettiLayer,
    register,
    /** Whether the piece `id` hangs from a pin or a screw now. */
    isHeld: (id: string) => held.has(id),
    toggle,
    bringHome,
    toggleScrews,
    blast,
    press,
    cycleMode,
    toggleSlowMotion,
    toggleSound,
    rain,
  };
};

export type PileControls = ReturnType<typeof usePile>;
