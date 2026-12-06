import type React from "react";
import { useEffect, useEffectEvent, useRef } from "react";
import { Text, View } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import DealButton from "components/DealButton";
import EdgeHandle from "components/EdgeHandle";
import LargeTitle from "components/LargeTitle";
import ThrowCardView from "components/ThrowCardView";
import { COLORS } from "constants/COLORS";
import { AWAY_OFFSET, EDGES, THROW_CARDS } from "constants/THROW";
import type { PileControls } from "hooks/usePile";
import type { ThrowArrangement } from "hooks/useThrowArrangement";

type ThrowScreenProps = {
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  /** How much of the bottom of the screen the home indicator takes, in points. */
  bottom: number;
  pile: PileControls;
  arrangement: ThrowArrangement;
};

/** How long the fall waits once the cards are home, in milliseconds, by when layout has placed every card. */
const ARM_DELAY = 150;

/** How far below the switcher the top edge's handle sits, in points. */
const TOP_HANDLE_OFFSET = 12;

/** What to tell someone about the other phones and the edges. */
const statusOf = (arrangement: ThrowArrangement) => {
  if (arrangement.phones.length === 0) {
    return "Looking for other phones on this Wi-Fi…";
  }
  if (
    arrangement.pick !== null &&
    arrangement.pick.phone !== arrangement.ownId
  ) {
    return `Now tap the edge touching ${arrangement.pickerName}.`;
  }
  if (arrangement.pick !== null) {
    return "Now tap the edge touching it on the other phone.";
  }
  if (arrangement.openings.length === 0) {
    return `${String(arrangement.phones.length + 1)} phones here. Tap an edge that touches another phone, then the edge it touches.`;
  }
  return "Flick a card off a green edge.";
};

// The home screen's widgets on every phone in the group at once. One phone holds them and the rest wait, their cards
// laid out off the screen. Each phone's edges join the edges they touch on the others, and the fall is on whenever
// the cards are home, as the tower's is, with every joined edge open, so a card flicked out of one lands on the phone
// beside, above or below.
const ThrowScreen: React.FunctionComponent<ThrowScreenProps> = ({
  top,
  bottom,
  pile,
  arrangement,
}) => {
  const isJoined = arrangement.ownId !== "";
  const deal = arrangement.key;
  /** Who held the cards and which edges were open when they last dropped, or null while they're home. */
  const dealtFor = useRef<string | null>(null);
  const arm = useEffectEvent(() => {
    if (pile.status === "STILL") {
      pile.toggle();
    }
  });
  const redeal = useEffectEvent(() => {
    void pile.bringHome();
  });

  // The fall is on whenever the cards are home. Once they move phones or an edge opens or closes, a fall dropped
  // before comes home to be dropped again. While they're home, each change waits the whole delay again, so a drop never
  // takes a card from where it was before layout moved it.
  useEffect(() => {
    if (!isJoined) {
      return undefined;
    }
    if (pile.status === "FALLING" && dealtFor.current === null) {
      dealtFor.current = deal;
      return undefined;
    }
    if (pile.status === "FALLING" && dealtFor.current !== deal) {
      redeal();
      return undefined;
    }
    if (pile.status !== "STILL") {
      return undefined;
    }
    dealtFor.current = null;
    const timer = setTimeout(arm, ARM_DELAY);
    return () => {
      clearTimeout(timer);
    };
  }, [pile.status, isJoined, deal]);

  const pressCard = (id: string) => (view: NativeView) => {
    pile.press(id, view);
  };

  return (
    <View layout={{ flex: 1 }}>
      <View layout={{ position: "absolute", top, left: 16, right: 16, gap: 8 }}>
        <LargeTitle text="Throw" />
        <View layout={{ paddingHorizontal: 4, paddingRight: 24 }}>
          <Text fontSize={15} color={COLORS.INK_SOFT}>
            {statusOf(arrangement)}
          </Text>
        </View>
        {!arrangement.hasCards && arrangement.phones.length > 0 && (
          <DealButton onPress={arrangement.deal} />
        )}
      </View>
      {THROW_CARDS.map((card) => (
        <ThrowCardView
          key={card.id}
          card={card}
          top={top}
          offset={arrangement.hasCards ? 0 : AWAY_OFFSET}
          ref={pile.register(card.id)}
          onPress={pressCard(card.id)}
        />
      ))}
      {/* Above the cards, so a card lying on an edge never keeps its bar from a tap. */}
      {EDGES.map((edge) => (
        <EdgeHandle
          key={edge}
          edge={edge}
          state={arrangement.stateOf(edge)}
          top={top - TOP_HANDLE_OFFSET}
          bottom={bottom}
          onPress={() => {
            arrangement.press(edge);
          }}
        />
      ))}
    </View>
  );
};

export default ThrowScreen;
