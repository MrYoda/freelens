/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { afterApplicationIsLoadedInjectionToken } from "@freelensapp/application";
import { sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { getInjectable } from "@ogre-tools/injectable";
import { productNavigationDebug } from "../../../common/product-navigation/debug";
import { productNavigationTargetReadyChannel } from "../../../common/product-navigation/target-channel";
import hostedClusterIdInjectable from "../../cluster-frame-context/hosted-cluster-id.injectable";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";

const productNavigationTargetReadyInjectable = getInjectable({
  id: "product-navigation-target-ready",
  instantiate: (di) => ({
    run: () => {
      if (!di.inject(currentlyInClusterFrameInjectable)) {
        productNavigationDebug("root-renderer", "frame-ready-skipped-in-root");
        return;
      }

      const clusterId = di.inject(hostedClusterIdInjectable);
      const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

      sendMessageToChannel(productNavigationTargetReadyChannel, clusterId);
      productNavigationDebug("cluster-renderer", "frame-ready-sent", { hasClusterId: Boolean(clusterId) });
    },
  }),
  // Message-channel listeners are started during onLoadOfApplication. Announce
  // readiness only in the following lifecycle slot so a target sent in response
  // cannot arrive before the cluster frame has enlisted its target listener.
  injectionToken: afterApplicationIsLoadedInjectionToken,
});

export default productNavigationTargetReadyInjectable;
