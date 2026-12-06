import { useEffect, useState } from "react";
import { Gravity, type Pair } from "nitro-ui-gravity";

/**
 * The link to the other phone, once `open` has started looking for it, and the other phone's name while it's linked.
 * The link stays up from then on, so the phones keep each other across screens.
 */
export const usePair = () => {
  const [pair, setPair] = useState<Pair | null>(null);
  const [partnerName, setPartnerName] = useState("");

  useEffect(() => {
    if (pair === null) {
      return undefined;
    }
    const subscription = pair.addOnChangeListener(setPartnerName);
    return () => {
      subscription.remove();
    };
  }, [pair]);

  /** Starts looking for the other phone, unless it's looking already. On iOS, the first time asks to. */
  const open = () => {
    if (pair === null) {
      setPair(Gravity.pair());
    }
  };

  return { pair, partnerName, open };
};

export type PairControls = ReturnType<typeof usePair>;
