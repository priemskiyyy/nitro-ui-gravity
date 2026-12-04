import type React from "react";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import ConfettiPiece from "components/ConfettiPiece";
import { CONFETTI, CONFETTI_SIZE } from "constants/CONFETTI";

type ConfettiShowerProps = {
  /** Which shower this is, from 0, so each falls from a little to the side of the last. */
  shower: number;
  /** Where the top row starts, in points from the top of the screen. */
  top: number;
  register: (
    id: string
  ) => (view: NativeView | null) => (() => void) | undefined;
};

const COLUMNS = 10;
const SPACING = CONFETTI_SIZE + 2;

// Up at the top, behind the control bar, so it pours out from under it. Nothing that falls is up there, so the new
// views don't start inside another.
const ConfettiShower: React.FunctionComponent<ConfettiShowerProps> = ({
  shower,
  top,
  register,
}) => {
  // The golden ratio spreads showers' offsets evenly, without two landing in the same columns.
  const offset = ((shower * 0.618) % 1) * SPACING - SPACING / 2;

  return CONFETTI.map((emoji, index) => (
    <ConfettiPiece
      key={`${String(shower)}-${String(index)}`}
      emoji={emoji}
      left={24 + offset + (index % COLUMNS) * SPACING}
      top={top + Math.floor(index / COLUMNS) * SPACING}
      ref={register(`confetti-${String(shower)}-${String(index)}`)}
    />
  ));
};

export default ConfettiShower;
