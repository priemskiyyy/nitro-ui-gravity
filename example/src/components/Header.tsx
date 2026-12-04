import type React from "react";
import { Text, View } from "nitro-ui-renderer";

import DropButton from "components/DropButton";
import { COLORS } from "constants/COLORS";
import type { PileStatus } from "hooks/usePile";

type HeaderProps = {
  status: PileStatus;
  onDropPress: () => void;
};

// Sits above every piece, so a pile on the floor never covers the button.
const Header: React.FunctionComponent<HeaderProps> = ({
  status,
  onDropPress,
}) => (
  <View layout={{ width: "100%", alignItems: "flex-start", marginBottom: 8 }}>
    <Text fontSize={34} fontWeight="bold" color={COLORS.TEXT}>
      Shake your phone
    </Text>
    <Text fontSize={17} color={COLORS.MUTED} layout={{ marginTop: 6 }}>
      Everything below falls under real physics. Tilt to steer the pile.
    </Text>
    <DropButton status={status} onPress={onDropPress} />
  </View>
);

export default Header;
