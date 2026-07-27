/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getMessageChannelListenerInjectable, sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import navigateToPodsInjectable from "../../../common/front-end-routing/routes/cluster/workloads/pods/navigate-to-pods.injectable";
import {
  productNavigationTargetAppliedChannel,
  productNavigationTargetChannel,
} from "../../../common/product-navigation/target-channel";
import selectedNamespacesStorageInjectable from "../../../features/namespace-filtering/renderer/storage.injectable";
import hostedClusterIdInjectable from "../../cluster-frame-context/hosted-cluster-id.injectable";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";

const applyProductNavigationTargetListenerInjectable = getMessageChannelListenerInjectable({
  id: "apply-product-navigation-target",
  channel: productNavigationTargetChannel,
  getHandler: (di) => {
    if (!di.inject(currentlyInClusterFrameInjectable)) {
      return () => undefined;
    }

    const hostedClusterId = di.inject(hostedClusterIdInjectable);
    const selectedNamespacesStorage = di.inject(selectedNamespacesStorageInjectable);
    const navigateToPods = di.inject(navigateToPodsInjectable);
    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

    return ({ clusterId, namespace }) => {
      if (clusterId !== hostedClusterId) {
        return;
      }

      selectedNamespacesStorage.set([namespace]);
      navigateToPods();
      sendMessageToChannel(productNavigationTargetAppliedChannel, clusterId);
    };
  },
  causesSideEffects: true,
});

export default applyProductNavigationTargetListenerInjectable;
