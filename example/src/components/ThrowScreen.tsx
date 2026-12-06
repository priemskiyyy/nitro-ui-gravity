import type React from "react";
import { useEffect, useEffectEvent } from "react";
import { Text, View } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import LargeTitle from "components/LargeTitle";
import ThrowCardView from "components/ThrowCardView";
import { COLORS } from "constants/COLORS";
import { THROW_CARDS, THROW_EDGE, WAITING_OFFSET } from "constants/THROW";
import type { PileControls } from "hooks/usePile";

type ThrowScreenProps = {
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
  /** Whether the pair is looking for the other phone, so a fall can open its edge onto it. */
  canThrow: boolean;
  /** The other phone's name, or "" while none is linked. */
  partnerName: string;
};

/** How long the fall waits once the cards are home, in milliseconds, by when layout has placed every card. */
const ARM_DELAY = 150;

/** What to tell someone about the other phone. */
const statusOf = (partnerName: string) => {
  const side = THROW_EDGE === "RIGHT" ? "right" : "left";
  if (partnerName === "") {
    return "Looking for the other phone on this Wi-Fi…";
  }
  return `Flick a card off the ${side} edge, into ${partnerName}.`;
};

// The home screen's widgets, on two phones at once: the iPhone starts with them and the Galaxy waits, its cards laid
// out beyond its open edge. The fall is on whenever the cards are home, as the tower's is, with the edge facing the
// other phone open, so a card flicked out lands over there, and one flicked back lands here.
const ThrowScreen: React.FunctionComponent<ThrowScreenProps> = ({
  top,
  pile,
  canThrow,
  partnerName,
}) => {
  const arm = useEffectEvent(() => {
    if (pile.status === "STILL") {
      pile.toggle();
    }
  });

  useEffect(() => {
    if (pile.status !== "STILL" || !canThrow) {
      return undefined;
    }
    const timer = setTimeout(arm, ARM_DELAY);
    return () => {
      clearTimeout(timer);
    };
  }, [pile.status, canThrow]);

  const pressCard = (id: string) => (view: NativeView) => {
    pile.press(id, view);
  };

  return (
    <View layout={{ flex: 1 }}>
      <View layout={{ position: "absolute", top, left: 16, right: 16, gap: 4 }}>
        <LargeTitle text="Throw" />
        <View layout={{ paddingHorizontal: 4 }}>
          <Text fontSize={15} color={COLORS.INK_SOFT}>
            {statusOf(partnerName)}
          </Text>
        </View>
      </View>
      {THROW_CARDS.map((card) => (
        <ThrowCardView
          key={card.id}
          card={card}
          top={top}
          offset={WAITING_OFFSET}
          ref={pile.register(card.id)}
          onPress={pressCard(card.id)}
        />
      ))}
    </View>
  );
};

export default ThrowScreen;
