/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable } from "@freelensapp/messaging";
import { webContents } from "electron";
import { productNavigationTargetChannel } from "../../common/product-navigation/target-channel";
import productNavigationFrameRegistryInjectable from "./product-navigation-frame-registry.injectable";

const relayProductNavigationTargetInjectable = getMessageChannelListenerInjectable({
  id: "relay-product-navigation-target",
  channel: productNavigationTargetChannel,
  getHandler: (di) => {
    const frameRegistry = di.inject(productNavigationFrameRegistryInjectable);

    return (target) => {
      const frameCoordinates = frameRegistry.get(target.clusterId);

      if (!frameCoordinates) {
        return;
      }

      for (const contents of webContents.getAllWebContents()) {
        if (contents.isDestroyed() || contents.isCrashed()) {
          continue;
        }

        const containsTargetFrame = contents.mainFrame.framesInSubtree.some(
          (frame) => frame.processId === frameCoordinates.processId && frame.routingId === frameCoordinates.frameId,
        );

        if (containsTargetFrame) {
          contents.sendToFrame(
            [frameCoordinates.processId, frameCoordinates.frameId],
            productNavigationTargetChannel.id,
            target,
          );
        }
      }
    };
  },
  causesSideEffects: true,
});

export default relayProductNavigationTargetInjectable;
