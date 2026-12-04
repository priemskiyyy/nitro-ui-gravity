import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";

type ChipProps = {
  label: string;
  ref: React.Ref<ViewRef>;
};

const Chip: React.FunctionComponent<ChipProps> = ({ label, ref }) => (
  <View
    ref={ref}
    layout={{ paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1 }}
    style={{
      background: COLORS.SURFACE,
      cornerRadius: 20,
      borderColor: "#ffffff1f",
    }}
  >
    <Text fontSize={15} fontWeight="medium" color={COLORS.TEXT}>
      {label}
    </Text>
  </View>
);

export default Chip;
