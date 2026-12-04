import type React from "react";
import { useState } from "react";
import { View } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import LargeTitle from "components/LargeTitle";
import ProfileCard from "components/ProfileCard";
import SectionHeader from "components/SectionHeader";
import SettingsRow from "components/SettingsRow";
import SwitchButton from "components/SwitchButton";
import ValueButton from "components/ValueButton";
import { MODES } from "constants/MODES";
import { atLeftScrew, atRightScrew } from "constants/SPOTS";
import type { PileControls } from "hooks/usePile";
import type { Mount } from "types/Mount";
import type { Screws } from "types/Screws";

type SettingsScreenProps = {
  /** Where the content starts, in points from the top of the screen. */
  top: number;
  pile: PileControls;
};

type Side = "LEFT" | "RIGHT";

/** The screw a row hangs from once the screws are loosened: rows take turns, so they hang in two fans. */
const sideOf = (index: number): Side => (index % 2 === 0 ? "LEFT" : "RIGHT");

const mountOf = (side: Side): Mount => ({
  type: "SCREWED",
  spots: [side === "LEFT" ? atLeftScrew : atRightScrew],
});

// A settings screen whose settings work: the physics ones change the fall, even with their rows hanging off a screw.
// Loosening the screws drops each row to hang from one of its two, and tapping a hanging row pulls that one out too.
const SettingsScreen: React.FunctionComponent<SettingsScreenProps> = ({
  top,
  pile,
}) => {
  const [isAirplaneOn, setIsAirplaneOn] = useState(false);
  const [isWifiOn, setIsWifiOn] = useState(true);

  const screwsOf = (id: string, side: Side): Screws => {
    if (!pile.isLoose) {
      return "BOTH";
    }
    return pile.isHeld(id) ? side : "NONE";
  };

  /** The props every row shares: where it hangs from, its screws, and what tapping it does. */
  const rowProps = (id: string, index: number) => {
    const side = sideOf(index);
    return {
      screws: screwsOf(id, side),
      ref: pile.register(id, { mount: mountOf(side) }),
      onPress: (view: NativeView) => {
        pile.press(id, view);
      },
    };
  };

  const pressPiece = (id: string) => (view: NativeView) => {
    pile.press(id, view);
  };

  return (
    <View layout={{ flex: 1, paddingTop: top, paddingHorizontal: 16, gap: 6 }}>
      <LargeTitle
        text="Settings"
        ref={pile.register("settings-title")}
        onPress={pressPiece("settings-title")}
      />
      <ProfileCard
        ref={pile.register("profile")}
        onPress={pressPiece("profile")}
      />
      <SectionHeader text="Physics" ref={pile.register("physics-header")} />
      <SettingsRow
        icon="🌍"
        tint={["#6ec3ff", "#2f80ed"]}
        label="Gravity"
        {...rowProps("gravity", 0)}
      >
        <ValueButton
          value={`${MODES[pile.mode].emoji} ${MODES[pile.mode].label}`}
          onPress={pile.cycleMode}
        />
      </SettingsRow>
      <SettingsRow
        icon="🐢"
        tint={["#5ef0a0", "#18c6c0"]}
        label="Slow motion"
        {...rowProps("slow-motion", 1)}
      >
        <SwitchButton
          isOn={pile.isSlowMotion}
          onPress={pile.toggleSlowMotion}
        />
      </SettingsRow>
      <SettingsRow
        icon="🔊"
        tint={["#ff8fb1", "#ff3d7f"]}
        label="Sounds"
        {...rowProps("sounds", 2)}
      >
        <SwitchButton isOn={pile.isSoundOn} onPress={pile.toggleSound} />
      </SettingsRow>
      <SettingsRow
        icon="🔩"
        tint={["#c9c5d6", "#8d87a3"]}
        label="Screws"
        detail={
          pile.isLoose ? "Tap a row to pull its last one" : "Hold every row up"
        }
        {...rowProps("screws", 3)}
      >
        <SwitchButton
          isOn={pile.status === "STILL"}
          onPress={pile.toggleScrews}
        />
      </SettingsRow>
      <SectionHeader
        text="Connections"
        ref={pile.register("connections-header")}
      />
      <SettingsRow
        icon="✈️"
        tint={["#ffc24d", "#ff7a00"]}
        label="Airplane mode"
        {...rowProps("airplane-mode", 4)}
      >
        <SwitchButton
          isOn={isAirplaneOn}
          onPress={() => {
            setIsAirplaneOn(!isAirplaneOn);
          }}
        />
      </SettingsRow>
      <SettingsRow
        icon="📶"
        tint={["#6ec3ff", "#2f6bff"]}
        label="Wi-Fi"
        {...rowProps("wifi", 5)}
      >
        <SwitchButton
          isOn={isWifiOn}
          onPress={() => {
            setIsWifiOn(!isWifiOn);
          }}
        />
      </SettingsRow>
      <SettingsRow
        icon="🦀"
        tint={["#ffb199", "#ff6a3d"]}
        label="Physics engine"
        {...rowProps("engine", 6)}
      >
        <ValueButton value="Rapier" />
      </SettingsRow>
    </View>
  );
};

export default SettingsScreen;
