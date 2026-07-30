/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { productNavigationDebug } from "../../common/product-navigation/debug";
import { productNavigationTargetAppliedChannel } from "../../common/product-navigation/target-channel";

const relayProductNavigationTargetAppliedInjectable = getMessageChannelListenerInjectable({
  id: "relay-product-navigation-target-applied",
  channel: productNavigationTargetAppliedChannel,
  getHandler: (di) => {
    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

    return (clusterId) => {
      productNavigationDebug("main", "target-applied-received", { hasClusterId: Boolean(clusterId) });
      sendMessageToChannel(productNavigationTargetAppliedChannel, clusterId);
      productNavigationDebug("main", "target-applied-relayed");
    };
  },
  causesSideEffects: true,
});

export default relayProductNavigationTargetAppliedInjectable;
