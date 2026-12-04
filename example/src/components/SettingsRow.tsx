import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";
import type { View as NativeView } from "nitro-ui-renderer/hybrids";

import Screw from "components/Screw";
import { COLORS } from "constants/COLORS";
import { SOFT_SHADOW } from "constants/SHADOWS";
import { SCREW_INSET } from "constants/SPOTS";
import { useTapGesture } from "hooks/useTapGesture";
import type { Screws } from "types/Screws";

type SettingsRowProps = {
  icon: string;
  /** The colours of the tile behind the icon, from its top left to its bottom right. */
  tint: [string, string];
  label: string;
  /** A second line under the label, if there's more to say. */
  detail?: string;
  screws: Screws;
  /** What the row sets, at its end: a switch or a value. */
  children: React.ReactNode;
  ref: React.Ref<ViewRef>;
  /** Tapping the row anywhere its control doesn't take the tap. */
  onPress: (view: NativeView) => void;
};

const ROW_HEIGHT = 52;

// Each row is a card of its own, rather than a line in a group, so each falls on its own.
const SettingsRow: React.FunctionComponent<SettingsRowProps> = ({
  icon,
  tint,
  label,
  detail,
  screws,
  children,
  ref,
  onPress,
}) => {
  // The tap is on the row's icon and labels, beside its control rather than around it: on Android, a view's tap
  // gesture sees every touch inside it and fires as well as its children's, so a switch's tap would press its row too.
  // The labels are in the row, which is what a press acts on.
  const tap = useTapGesture((labels) => {
    if (labels.parent !== undefined) {
      onPress(labels.parent);
    }
  });

  return (
    <View
      ref={ref}
      layout={{
        height: ROW_HEIGHT,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        paddingLeft: SCREW_INSET * 2,
        paddingRight: SCREW_INSET * 2,
      }}
      style={{
        background: COLORS.CARD,
        cornerRadius: 16,
        boxShadow: SOFT_SHADOW,
      }}
    >
      {screws === "BOTH" || screws === "LEFT" ? (
        <Screw side="LEFT" inset={SCREW_INSET} />
      ) : null}
      {screws === "BOTH" || screws === "RIGHT" ? (
        <Screw side="RIGHT" inset={SCREW_INSET} />
      ) : null}
      <View
        layout={{
          flex: 1,
          alignSelf: "stretch",
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
        }}
        gestureRecognizers={tap}
      >
        <View
          layout={{
            width: 30,
            height: 30,
            alignItems: "center",
            justifyContent: "center",
          }}
          style={{
            background: {
              type: "linear-gradient",
              colors: tint,
              start: { x: 0, y: 0 },
              end: { x: 1, y: 1 },
            },
            cornerRadius: 8,
          }}
        >
          <Text fontSize={17}>{icon}</Text>
        </View>
        <View layout={{ flex: 1, gap: 1 }}>
          <Text fontSize={16} fontWeight="semibold" color={COLORS.INK}>
            {label}
          </Text>
          {detail === undefined ? null : (
            <Text fontSize={12} color={COLORS.INK_SOFT}>
              {detail}
            </Text>
          )}
        </View>
      </View>
      {children}
    </View>
  );
};

export default SettingsRow;
