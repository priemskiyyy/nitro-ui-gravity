import type React from "react";
import { View } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";

type SwitchTrackProps = {
  isOn: boolean;
};

/** How a switch looks: green with the knob at the right when on, and grey with it at the left when off. */
const SwitchTrack: React.FunctionComponent<SwitchTrackProps> = ({ isOn }) => (
  <View
    layout={{
      width: 51,
      height: 31,
      padding: 2,
      alignItems: isOn ? "flex-end" : "flex-start",
    }}
    style={{
      background: isOn ? COLORS.GREEN : COLORS.TRACK,
      cornerRadius: 15.5,
    }}
  >
    <View
      layout={{ width: 27, height: 27 }}
      style={{ background: COLORS.WHITE, cornerRadius: 13.5 }}
    />
  </View>
);

export default SwitchTrack;
