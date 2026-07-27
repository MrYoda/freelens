/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { clusterVisibilityChannel } from "../../../common/cluster/visibility-channel";
import { productNavigationDebug } from "../../../common/product-navigation/debug";
import { productNavigationTargetChannel } from "../../../common/product-navigation/target-channel";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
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
        productNavigationDebug("root-renderer", "visibility-without-cluster");
        return;
      }

      const storageKey = getSelectedProductNavigationNamespaceStorageKey(clusterId);
      const namespace = window.localStorage.getItem(storageKey);

      if (!namespace) {
        productNavigationDebug("root-renderer", "visibility-without-pending-target");
        return;
      }

      // A newly created frame can become visible before its application-level
      // message listeners have started. Keep the target pending until the frame
      // acknowledges applying it; the ready handshake will retry this send.
      sendMessageToChannel(productNavigationTargetChannel, { clusterId, namespace });
      productNavigationDebug("root-renderer", "pending-target-sent-after-visibility");
    };
  },
  causesSideEffects: true,
});

export default sendPendingProductNavigationTargetListenerInjectable;
