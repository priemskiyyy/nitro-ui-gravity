import type React from "react";
import { useState } from "react";
import { Text, View, type ViewRef } from "nitro-ui-renderer";

import { COLORS } from "constants/COLORS";
import { useTapGesture } from "hooks/useTapGesture";

type CounterProps = {
  ref: React.Ref<ViewRef>;
};

// A button that keeps counting taps wherever it has fallen, to show the pieces are real views, not pictures.
const Counter: React.FunctionComponent<CounterProps> = ({ ref }) => {
  const [taps, setTaps] = useState(0);
  const tap = useTapGesture(() => {
    setTaps((count) => count + 1);
  });

  return (
    <View
      ref={ref}
      layout={{
        width: "60%",
        flexGrow: 1,
        height: 72,
        alignItems: "center",
        justifyContent: "center",
      }}
      style={{ background: COLORS.TEXT, cornerRadius: 36 }}
      gestureRecognizers={tap}
    >
      <Text fontSize={17} fontWeight="semibold" color={COLORS.BACKGROUND}>
        {taps === 0 ? "Tap me mid-air" : `Tapped ${String(taps)}×`}
      </Text>
    </View>
  );
};

export default Counter;
