import { RealtimeClient } from "@priemskiyyy/simulcast";
import { phoneGroup } from "nitro-ui-gravity/simulcast";

import { THROW_GROUP } from "constants/THROW_GROUP";

/** Simulcast over the phones in the throw group: channels between the phones, with no server. */
export const REALTIME = new RealtimeClient({
  adapter: phoneGroup(THROW_GROUP),
});

let disconnect: (() => void) | null = null;

/** Starts the realtime session, which joins the throw group, unless it's started already. */
export const connectRealtime = () => {
  if (disconnect === null) {
    disconnect = REALTIME.connect();
  }
};
