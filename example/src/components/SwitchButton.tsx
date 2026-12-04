import type React from "react";
import { View } from "nitro-ui-renderer";

import SwitchTrack from "components/SwitchTrack";
import { useTapGesture } from "hooks/useTapGesture";

type SwitchButtonProps = {
  isOn: boolean;
  onPress: () => void;
};

/** A switch that takes its own taps, so the row around it can take the rest. */
const SwitchButton: React.FunctionComponent<SwitchButtonProps> = ({
  isOn,
  onPress,
}) => {
  const tap = useTapGesture(onPress);

  return (
    <View
      layout={{ paddingVertical: 6, paddingLeft: 8 }}
      gestureRecognizers={tap}
    >
      <SwitchTrack isOn={isOn} />
    </View>
  );
};

export default SwitchButton;
