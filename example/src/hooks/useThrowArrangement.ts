import { useSyncExternalStore } from "react";
import {
  type Edge,
  useGroupId,
  useGroupValue,
  usePhones,
} from "nitro-ui-gravity";

import { EDGES, FACING, SCREEN_GAP } from "constants/THROW";
import type { HandleState } from "types/HandleState";
import type { Opening } from "types/Opening";
import type { Side } from "types/Side";
import { isSameSide } from "utils/isSameSide";
import { THROW_GROUP } from "constants/THROW_GROUP";

/**
 * How the phones on the Throw screen lie: which edges of this phone touch which phones, and whether this phone holds
 * the cards. Tapping an edge here and then the edge touching it on another phone joins them, on both. Every phone
 * reads the same shared values, so they all agree.
 */
export const useThrowArrangement = () => {
  const ownId = useGroupId(THROW_GROUP);
  const phones = usePhones(THROW_GROUP);
  const native = useSyncExternalStore(
    THROW_GROUP.native.subscribe,
    THROW_GROUP.native.get
  );
  const [holder, setHolder] = useGroupValue(THROW_GROUP.value("holder"));
  const [joins, setJoins] = useGroupValue(THROW_GROUP.value("joins"));
  const [pick, setPick] = useGroupValue(THROW_GROUP.value("pick"));

  const linked = new Set(phones.map((phone) => phone.id));
  // Until a phone deals, or once the one that dealt has gone, the cards are on the phone with the smallest id.
  const cardHolder =
    linked.has(holder) || holder === ownId
      ? holder
      : [ownId, ...linked].toSorted()[0];
  const hasCards = ownId === "" || cardHolder === ownId;

  const nameOf = (phone: string) =>
    phones.find((each) => each.id === phone)?.name ?? "";

  /** The phone joined to `edge` of this one, if any. */
  const partnerOf = (edge: Edge) => {
    const own: Side = { phone: ownId, edge };
    const join = joins.find((each) =>
      each.some((side) => isSameSide(side, own))
    );
    return join?.find((side) => !isSameSide(side, own));
  };

  const openings: Opening[] = [];
  for (const edge of EDGES) {
    const partner = partnerOf(edge);
    if (native !== null && partner !== undefined) {
      openings.push({
        edge,
        group: native,
        phone: partner.phone,
        gap: SCREEN_GAP,
      });
    }
  }

  const stateOf = (edge: Edge): HandleState => {
    if (partnerOf(edge) !== undefined) {
      return "JOINED";
    }
    if (pick?.phone === ownId && pick.edge === edge) {
      return "PICKED";
    }
    if (pick !== null && pick.phone !== ownId && FACING[pick.edge] === edge) {
      return "READY";
    }
    return "IDLE";
  };

  /**
   * Taps `edge`'s handle: unjoins it if it's joined, joins it to the edge tapped on another phone if that one faces
   * it, or picks it, for the edge touching it on another phone to be tapped next.
   */
  const press = (edge: Edge) => {
    if (ownId === "") {
      return;
    }
    const own: Side = { phone: ownId, edge };
    const joined = joins.find((join) =>
      join.some((side) => isSameSide(side, own))
    );
    if (joined !== undefined) {
      setJoins(joins.filter((join) => join !== joined));
      return;
    }
    if (pick !== null && pick.phone !== ownId && FACING[pick.edge] === edge) {
      const others = joins.filter(
        (join) => !join.some((side) => isSameSide(side, pick))
      );
      setJoins([...others, [pick, own]]);
      setPick(null);
      return;
    }
    setPick(pick !== null && isSameSide(pick, own) ? null : own);
  };

  /** Brings every card to this phone. */
  const deal = () => {
    setHolder(ownId);
  };

  return {
    ownId,
    phones,
    hasCards,
    openings,
    /** Changes whenever the cards must be dealt again: they move phones, or an edge opens or closes. */
    key: `${String(hasCards)}:${openings.map((opening) => `${opening.edge}>${opening.phone}`).join(",")}`,
    pick,
    pickerName: pick === null ? "" : nameOf(pick.phone),
    nameOf,
    partnerOf,
    stateOf,
    press,
    deal,
  };
};

export type ThrowArrangement = ReturnType<typeof useThrowArrangement>;
