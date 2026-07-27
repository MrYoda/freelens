/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { productNavigationTargetChannel } from "../../common/product-navigation/target-channel";

const relayProductNavigationTargetInjectable = getMessageChannelListenerInjectable({
  id: "relay-product-navigation-target",
  channel: productNavigationTargetChannel,
  getHandler: (di) => {
    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

    return (target) => sendMessageToChannel(productNavigationTargetChannel, target);
  },
  causesSideEffects: true,
});

export default relayProductNavigationTargetInjectable;
