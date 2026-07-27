/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable } from "@freelensapp/messaging";
import { productNavigationDebug } from "../../../common/product-navigation/debug";
import { productNavigationTargetAppliedChannel } from "../../../common/product-navigation/target-channel";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

const clearAppliedProductNavigationTargetListenerInjectable = getMessageChannelListenerInjectable({
  id: "clear-applied-product-navigation-target",
  channel: productNavigationTargetAppliedChannel,
  getHandler: (di) => {
    if (di.inject(currentlyInClusterFrameInjectable)) {
      return () => undefined;
    }

    return (clusterId) => {
      window.localStorage.removeItem(getSelectedProductNavigationNamespaceStorageKey(clusterId));
      productNavigationDebug("root-renderer", "pending-target-cleared");
    };
  },
  causesSideEffects: true,
});

export default clearAppliedProductNavigationTargetListenerInjectable;
