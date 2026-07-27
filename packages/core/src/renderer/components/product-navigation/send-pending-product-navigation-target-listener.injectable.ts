/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import {
  getMessageChannelListenerInjectable,
  sendMessageToChannelInjectionToken,
} from "@freelensapp/messaging";
import { clusterVisibilityChannel } from "../../../common/cluster/visibility-channel";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
import { productNavigationTargetChannel } from "./product-navigation-target-channel";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

const sendPendingProductNavigationTargetListenerInjectable = getMessageChannelListenerInjectable({
  id: "send-pending-product-navigation-target",
  channel: clusterVisibilityChannel,
  getHandler: (di) => {
    if (di.inject(currentlyInClusterFrameInjectable)) {
      return () => undefined;
    }

    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

    return (clusterId) => {
      if (!clusterId) {
        return;
      }

      const storageKey = getSelectedProductNavigationNamespaceStorageKey(clusterId);
      const namespace = window.localStorage.getItem(storageKey);

      if (!namespace) {
        return;
      }

      sendMessageToChannel(productNavigationTargetChannel, { clusterId, namespace });
      window.localStorage.removeItem(storageKey);
    };
  },
  causesSideEffects: true,
});

export default sendPendingProductNavigationTargetListenerInjectable;
