import type React from "react";
import type { ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import AppIcon from "components/AppIcon";
import MusicWidget from "components/MusicWidget";
import NotificationCard from "components/NotificationCard";
import WeatherWidget from "components/WeatherWidget";
import type { Placement } from "types/Placement";
import type { ThrowCard } from "types/ThrowCard";
import { assertUnreachable } from "utils/assertUnreachable";

type ThrowCardViewProps = {
  card: ThrowCard;
  /** Where the screen's content starts, in points from the top, and how far right of its place the card is laid out. */
  top: number;
  offset: number;
  ref: React.Ref<ViewRef>;
  onPress: (view: NativeView) => void;
};

const ThrowCardView: React.FunctionComponent<ThrowCardViewProps> = ({
  card,
  top,
  offset,
  ref,
  onPress,
}) => {
  const placement: Placement = {
    ...card.placement,
    left: card.placement.left + offset,
    top: card.placement.top + top,
  };
  if (card.type === "WEATHER") {
    return <WeatherWidget placement={placement} ref={ref} onPress={onPress} />;
  }
  if (card.type === "MUSIC") {
    return <MusicWidget placement={placement} ref={ref} onPress={onPress} />;
  }
  if (card.type === "NOTIFICATION") {
    return (
      <NotificationCard placement={placement} ref={ref} onPress={onPress} />
    );
  }
  if (card.type === "APP_ICON") {
    return (
      <AppIcon
        emoji={card.emoji}
        label={card.label}
        colors={card.colors}
        placement={placement}
        ref={ref}
        onPress={onPress}
      />
    );
  }
  return assertUnreachable(card);
};

export default ThrowCardView;
