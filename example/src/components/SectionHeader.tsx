import type React from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";

type SectionHeaderProps = {
  text: string;
  ref: React.Ref<ViewRef>;
};

/** The small capitals over a group of settings. */
const SectionHeader: React.FunctionComponent<SectionHeaderProps> = ({
  text,
  ref,
}) => (
  <View
    ref={ref}
    layout={{ alignSelf: "flex-start", paddingHorizontal: 6, marginTop: 10 }}
  >
    <Text fontSize={13} fontWeight="semibold" color={COLORS.INK_SOFT}>
      {text.toUpperCase()}
    </Text>
  </View>
);

export default SectionHeader;
