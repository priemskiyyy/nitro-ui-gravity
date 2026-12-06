import { useEffect, useEffectEvent, useRef, useState } from "react";
import { type Edge, type Fall, Gravity, type Pair } from "nitro-ui-gravity";
import { AnimationCurve, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import { useFallSettings } from "hooks/useFallSettings";
import type { Mount, Size, Spot } from "types/Mount";
import { assertUnreachable } from "utils/assertUnreachable";
import { centreOf } from "utils/centreOf";

type Pile =
  | { type: "STILL" }
  /** `isLoose` if the screws were loosened, so screwed pieces hang from them. */
  | { type: "FALLING"; fall: Fall; isLoose: boolean }
  | { type: "RESTORING" };

export type PileStatus = Pile["type"];

/** A piece's view, how it's held when the pile drops, and how heavy it is for its size, as a share of the usual. */
type Piece = { view: NativeView; mount: Mount; density: number };

/** How a piece is held when the pile drops, and how heavy it is: free, and as heavy as any other, unless told. */
type PieceOptions = { mount?: Mount; density?: number };

/** Whether a drop loosens the screws, so screwed pieces hang from them instead of falling. */
type DropOptions = { isLoose: boolean };

/** The edge a drop opens onto the other phone, the pair linking them, and how far apart the screens are, in centimetres. */
type Opening = { edge: Edge; pair: Pair; gap: number };

type PileOptions = {
  /** Whether a drop throws everything into the air before it falls. */
  shouldToss: boolean;
  /** Whether a drop stops every piece's spin, so a stack laid out to stand stands until something knocks it. */
  shouldSteady: boolean;
  /** The edge a drop opens onto the other phone, if any, so pieces are thrown across. */
  opening: Opening | null;
};

/** The most showers of confetti at once: a hundred emoji on top of the screen's own views. */
const MAX_SHOWERS = 5;

/** How long confetti takes to fade away when the screen is put back, in seconds. */
const CONFETTI_FADE = 0.35;

const FREE: Mount = { type: "FREE" };
const TIGHT: DropOptions = { isLoose: false };
const LOOSE: DropOptions = { isLoose: true };

const pinAt = (fall: Fall, view: NativeView, spots: Spot[], size: Size) => {
  for (const spot of spots) {
    const point = spot(size);
    fall.pin(view, point.x, point.y);
  }
};

/**
 * Holds `piece` in `fall` as its mount says, with its spots found on it at `size`, and says whether a tap takes it
 * out. A piece linked to one that isn't there falls free, and a tap doesn't take a view out of the sling: pulling it
 * back does.
 */
const holdPiece = (
  fall: Fall,
  piece: Piece,
  size: Size,
  pieces: Map<string, Piece>,
  { isLoose }: DropOptions
): boolean => {
  const { view, mount } = piece;
  if (mount.type === "FREE") {
    return false;
  }
  if (mount.type === "PINNED") {
    pinAt(fall, view, mount.spots, size);
    return true;
  }
  if (mount.type === "SCREWED") {
    if (!isLoose) {
      return false;
    }
    pinAt(fall, view, mount.spots, size);
    return true;
  }
  if (mount.type === "LINKED") {
    const other = pieces.get(mount.to);
    if (other === undefined) {
      return false;
    }
    const point = mount.spot(size);
    fall.join(view, other.view, point.x, point.y);
    return true;
  }
  if (mount.type === "SLUNG") {
    fall.sling(view);
    return false;
  }
  return assertUnreachable(mount);
};

/**
 * Every view registered with `register` falls together: when the phone is shaken, `toggle` is called, or something
 * blasts. Once they're down, shaking throws them about, and `toggle` rewinds them home. Pinned pieces hang from their
 * pins, screwed ones from their screws once the screws are loosened, and linked ones from the pieces they're linked
 * to. Showers of confetti join the same fall, and fade away as it's put back.
 */
export const usePile = ({ shouldToss, shouldSteady, opening }: PileOptions) => {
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
  const [showers, setShowers] = useState(0);
  const settings = useFallSettings();
  const current = pile.type === "FALLING" ? pile.fall : null;

  const drop = (options: DropOptions): Fall => {
    // Measured before the fall moves anything, so each spot is found on the view as it's laid out.
    const sizes = new Map(
      [...pieces.current].map(([id, piece]) => [
        id,
        piece.view.getFrameInWindow(),
      ])
    );
    const views = [...pieces.current.values()].map((piece) => piece.view);
    const fall = Gravity.drop(views);
    settings.apply(fall);
    if (shouldSteady) {
      fall.steady();
    }
    const hanging = new Set<string>();
    for (const [id, piece] of pieces.current) {
      fall.setDensity(piece.view, piece.density);
      const size = sizes.get(id);
      if (
        size !== undefined &&
        holdPiece(fall, piece, size, pieces.current, options)
      ) {
        hanging.add(id);
      }
    }
    // Opened once every piece is held, so pieces laid out beyond the edge wait there for the other phone.
    if (opening !== null) {
      fall.openEdge(opening.edge, opening.pair, opening.gap);
    }
    falling.current = new Set(views);
    setHeld(hanging);
    setPile({ type: "FALLING", fall, isLoose: options.isLoose });
    return fall;
  };

  /** Drops everything, thrown into the air first if the screen wants it. */
  const fling = (options: DropOptions) => {
    const fall = drop(options);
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

  /** Drops everything if it's up, as `options` say, or rewinds it home if it's down. */
  const toggleWith = (options: DropOptions) => {
    if (pile.type === "STILL") {
      fling(options);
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

  const toggle = () => {
    toggleWith(TIGHT);
  };

  /**
   * Loosens the screws, so screwed pieces are thrown up and swing down to hang from one screw each while the rest
   * fall, or, once anything is down, tightens them: everything goes back.
   */
  const toggleScrews = () => {
    toggleWith(LOOSE);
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

  /** Blasts everything away from `(x, y)`, in the window's coordinates, dropping it first if it's still up. */
  const blast = (x: number, y: number) => {
    if (pile.type === "STILL") {
      drop(TIGHT).blast(x, y);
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

  /**
   * Tapping the piece `id`: if anything holds it, a pin, a screw or a link, it comes off, and otherwise everything
   * blasts away.
   */
  const press = (id: string, view: NativeView) => {
    if (pile.type === "FALLING" && held.has(id)) {
      pile.fall.unpin(view);
      setHeld(new Set([...held].filter((other) => other !== id)));
      return;
    }
    const centre = centreOf(view);
    blast(centre.x, centre.y);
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
      fling(TIGHT);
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
      fling(TIGHT);
    }
  });

  useEffect(() => {
    const subscription = Gravity.addOnShakeListener(handleShake);
    return () => {
      subscription.remove();
    };
  }, []);

  /** A ref for the view of the piece `id`, which keeps it in the pile while it's mounted, held and weighed as told. */
  const register =
    (id: string, { mount = FREE, density = 1 }: PieceOptions = {}) =>
    (view: NativeView | null) => {
      if (view === null) {
        return undefined;
      }
      pieces.current.set(id, { view, mount, density });
      return () => {
        pieces.current.delete(id);
      };
    };

  return {
    status: pile.type,
    fall: current,
    /** Whether the screws are out, with the screwed pieces hanging or fallen. */
    isLoose: pile.type === "FALLING" && pile.isLoose,
    mode: settings.mode,
    isSlowMotion: settings.isSlowMotion,
    isSoundOn: settings.isSoundOn,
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
    cycleMode: () => {
      settings.cycleMode(current);
    },
    toggleSlowMotion: () => {
      settings.toggleSlowMotion(current);
    },
    toggleSound: () => {
      settings.toggleSound(current);
    },
    rain,
  };
};

export type PileControls = ReturnType<typeof usePile>;
