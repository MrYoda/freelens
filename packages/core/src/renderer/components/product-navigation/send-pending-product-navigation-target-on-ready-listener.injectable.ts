/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
import {
  productNavigationTargetChannel,
  productNavigationTargetReadyChannel,
} from "./product-navigation-target-channel";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

const sendPendingProductNavigationTargetOnReadyListenerInjectable = getMessageChannelListenerInjectable({
  id: "send-pending-product-navigation-target-on-ready",
  channel: productNavigationTargetReadyChannel,
  getHandler: (di) => {
    if (di.inject(currentlyInClusterFrameInjectable)) {
      return () => undefined;
    }

    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

    return (clusterId) => {
      const namespace = window.localStorage.getItem(getSelectedProductNavigationNamespaceStorageKey(clusterId));

      if (namespace) {
        sendMessageToChannel(productNavigationTargetChannel, { clusterId, namespace });
      }
    };
  },
  causesSideEffects: true,
});

export default sendPendingProductNavigationTargetOnReadyListenerInjectable;
