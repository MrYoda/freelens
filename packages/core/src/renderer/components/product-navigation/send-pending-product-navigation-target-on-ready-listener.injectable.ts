/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { productNavigationDebug } from "../../../common/product-navigation/debug";
import {
  productNavigationTargetChannel,
  productNavigationTargetReadyChannel,
} from "../../../common/product-navigation/target-channel";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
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

      productNavigationDebug("root-renderer", "frame-ready-received", {
        hasClusterId: Boolean(clusterId),
        hasPendingNamespace: Boolean(namespace),
      });

      if (namespace) {
        sendMessageToChannel(productNavigationTargetChannel, { clusterId, namespace });
        productNavigationDebug("root-renderer", "pending-target-sent-after-ready");
      }
    };
  },
  causesSideEffects: true,
});

export default sendPendingProductNavigationTargetOnReadyListenerInjectable;
