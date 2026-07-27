/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { productNavigationTargetAppliedChannel } from "../../common/product-navigation/target-channel";

const relayProductNavigationTargetAppliedInjectable = getMessageChannelListenerInjectable({
  id: "relay-product-navigation-target-applied",
  channel: productNavigationTargetAppliedChannel,
  getHandler: (di) => {
    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

    return (clusterId) => sendMessageToChannel(productNavigationTargetAppliedChannel, clusterId);
  },
  causesSideEffects: true,
});

export default relayProductNavigationTargetAppliedInjectable;
