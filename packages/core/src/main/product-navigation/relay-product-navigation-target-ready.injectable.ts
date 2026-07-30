/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { productNavigationDebug } from "../../common/product-navigation/debug";
import { productNavigationTargetReadyChannel } from "../../common/product-navigation/target-channel";
import productNavigationFrameRegistryInjectable from "./product-navigation-frame-registry.injectable";

const relayProductNavigationTargetReadyInjectable = getMessageChannelListenerInjectable({
  id: "relay-product-navigation-target-ready",
  channel: productNavigationTargetReadyChannel,
  getHandler: (di) => {
    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);
    const frameRegistry = di.inject(productNavigationFrameRegistryInjectable);

    return (clusterId, frameCoordinates) => {
      productNavigationDebug("main", "frame-ready-received", {
        hasClusterId: Boolean(clusterId),
        hasFrameCoordinates: Boolean(frameCoordinates),
        frameId: frameCoordinates?.frameId,
        processId: frameCoordinates?.processId,
      });

      if (frameCoordinates) {
        frameRegistry.set(clusterId, frameCoordinates);
        productNavigationDebug("main", "frame-registered", { registeredFrameCount: frameRegistry.size });
      }

      sendMessageToChannel(productNavigationTargetReadyChannel, clusterId);
      productNavigationDebug("main", "frame-ready-relayed");
    };
  },
  causesSideEffects: true,
});

export default relayProductNavigationTargetReadyInjectable;
