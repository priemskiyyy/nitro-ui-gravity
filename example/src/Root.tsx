import type React from "react";
import { RealtimeProvider } from "@priemskiyyy/simulcast-react";

import App from "App";
import { REALTIME } from "utils/realtime";

/** The app, with Simulcast over the phones in the throw group for every screen to listen on. */
const Root: React.FunctionComponent = () => (
  <RealtimeProvider client={REALTIME}>
    <App />
  </RealtimeProvider>
);

export default Root;
