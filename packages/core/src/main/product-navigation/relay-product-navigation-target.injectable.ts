/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable } from "@freelensapp/messaging";
import { webContents } from "electron";
import { productNavigationDebug } from "../../common/product-navigation/debug";
import { productNavigationTargetChannel } from "../../common/product-navigation/target-channel";
import productNavigationFrameRegistryInjectable from "./product-navigation-frame-registry.injectable";

const relayProductNavigationTargetInjectable = getMessageChannelListenerInjectable({
  id: "relay-product-navigation-target",
  channel: productNavigationTargetChannel,
  getHandler: (di) => {
    const frameRegistry = di.inject(productNavigationFrameRegistryInjectable);

    return (target) => {
      const frameCoordinates = frameRegistry.get(target.clusterId);

      productNavigationDebug("main", "target-received", {
        hasClusterId: Boolean(target.clusterId),
        hasNamespace: Boolean(target.namespace),
        frameRegistered: Boolean(frameCoordinates),
        registeredFrameCount: frameRegistry.size,
      });

      if (!frameCoordinates) {
        productNavigationDebug("main", "target-dropped-without-frame");
        return;
      }

      const allWebContents = webContents.getAllWebContents();
      let matchingWebContentsCount = 0;
      let deliveryCount = 0;

      productNavigationDebug("main", "target-delivery-started", { webContentsCount: allWebContents.length });

      for (const contents of allWebContents) {
        if (contents.isDestroyed() || contents.isCrashed()) {
          productNavigationDebug("main", "web-contents-skipped", {
            destroyed: contents.isDestroyed(),
            crashed: contents.isCrashed(),
          });
          continue;
        }

        const containsTargetFrame = contents.mainFrame.framesInSubtree.some(
          (frame) => frame.processId === frameCoordinates.processId && frame.routingId === frameCoordinates.frameId,
        );

        if (containsTargetFrame) {
          matchingWebContentsCount += 1;
          contents.sendToFrame(
            [frameCoordinates.processId, frameCoordinates.frameId],
            productNavigationTargetChannel.id,
            target,
          );
          deliveryCount += 1;
        }
      }

      productNavigationDebug("main", "target-delivery-finished", {
        matchingWebContentsCount,
        deliveryCount,
      });
    };
  },
  causesSideEffects: true,
});

export default relayProductNavigationTargetInjectable;
