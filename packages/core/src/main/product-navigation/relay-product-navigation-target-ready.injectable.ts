/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { productNavigationTargetReadyChannel } from "../../common/product-navigation/target-channel";

const relayProductNavigationTargetReadyInjectable = getMessageChannelListenerInjectable({
  id: "relay-product-navigation-target-ready",
  channel: productNavigationTargetReadyChannel,
  getHandler: (di) => {
    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

    return (clusterId) => sendMessageToChannel(productNavigationTargetReadyChannel, clusterId);
  },
  causesSideEffects: true,
});

export default relayProductNavigationTargetReadyInjectable;
