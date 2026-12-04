import { useState } from "react";
import type { Fall } from "nitro-ui-gravity";

import { MODES } from "constants/MODES";
import type { Mode } from "types/Mode";

/** How fast time passes in slow motion, as a share of real time. */
const SLOW_MOTION = 0.25;

const applyMode = (fall: Fall, mode: Mode) => {
  fall.setGravityScale(MODES[mode].gravityScale);
  fall.setBounciness(MODES[mode].bounciness);
};

const timeScaleOf = (isSlowMotion: boolean) => (isSlowMotion ? SLOW_MOTION : 1);

const volumeOf = (isSoundOn: boolean) => (isSoundOn ? 1 : 0);

/**
 * The settings a pile's falls play by: the mode, slow motion and sound. Each fall starts with them, and changing one
 * changes the fall that's down, if any, at once.
 */
export const useFallSettings = () => {
  const [mode, setMode] = useState<Mode>("EARTH");
  const [isSlowMotion, setIsSlowMotion] = useState(false);
  const [isSoundOn, setIsSoundOn] = useState(true);

  /** Sets a new fall up as the settings are now. */
  const apply = (fall: Fall) => {
    applyMode(fall, mode);
    fall.setTimeScale(timeScaleOf(isSlowMotion));
    fall.setSoundVolume(volumeOf(isSoundOn));
  };

  const cycleMode = (fall: Fall | null) => {
    const next = MODES[mode].next;
    setMode(next);
    if (fall !== null) {
      applyMode(fall, next);
    }
  };

  const toggleSlowMotion = (fall: Fall | null) => {
    setIsSlowMotion(!isSlowMotion);
    fall?.setTimeScale(timeScaleOf(!isSlowMotion));
  };

  const toggleSound = (fall: Fall | null) => {
    setIsSoundOn(!isSoundOn);
    fall?.setSoundVolume(volumeOf(!isSoundOn));
  };

  return {
    mode,
    isSlowMotion,
    isSoundOn,
    apply,
    cycleMode,
    toggleSlowMotion,
    toggleSound,
  };
};
