import type React from "react";
import type { Fall } from "nitro-ui-gravity";
import type { ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import AirplaneSwitch from "components/AirplaneSwitch";
import AppIcon from "components/AppIcon";
import Chip from "components/Chip";
import Counter from "components/Counter";
import FrameRateChip from "components/FrameRateChip";
import MusicWidget from "components/MusicWidget";
import NotificationCard from "components/NotificationCard";
import Tagline from "components/Tagline";
import WeatherWidget from "components/WeatherWidget";
import type { Piece } from "types/Piece";
import { assertUnreachable } from "utils/assertUnreachable";

type PieceViewProps = {
  piece: Piece;
  /** The fall under way, or null, for the pieces that show it. */
  fall: Fall | null;
  ref: React.Ref<ViewRef>;
  /** Tapping a piece that isn't a control of its own. */
  onPress: (view: NativeView) => void;
};

const PieceView: React.FunctionComponent<PieceViewProps> = ({
  piece,
  fall,
  ref,
  onPress,
}) => {
  if (piece.type === "TAGLINE") {
    return <Tagline text={piece.text} ref={ref} onPress={onPress} />;
  }
  if (piece.type === "WEATHER") {
    return <WeatherWidget ref={ref} onPress={onPress} />;
  }
  if (piece.type === "MUSIC") {
    return <MusicWidget ref={ref} onPress={onPress} />;
  }
  if (piece.type === "NOTIFICATION") {
    return <NotificationCard ref={ref} onPress={onPress} />;
  }
  if (piece.type === "APP_ICON") {
    return (
      <AppIcon
        emoji={piece.emoji}
        label={piece.label}
        colors={piece.colors}
        ref={ref}
        onPress={onPress}
      />
    );
  }
  if (piece.type === "COUNTER") {
    return <Counter ref={ref} />;
  }
  if (piece.type === "SWITCH") {
    return <AirplaneSwitch emoji={piece.emoji} ref={ref} />;
  }
  if (piece.type === "CHIP") {
    return <Chip label={piece.label} ref={ref} onPress={onPress} />;
  }
  if (piece.type === "FRAME_RATE") {
    return <FrameRateChip fall={fall} ref={ref} onPress={onPress} />;
  }
  return assertUnreachable(piece);
};

export default PieceView;
