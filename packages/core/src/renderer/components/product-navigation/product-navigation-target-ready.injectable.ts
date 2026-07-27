/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { onLoadOfApplicationInjectionToken } from "@freelensapp/application";
import { sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { getInjectable } from "@ogre-tools/injectable";
import { productNavigationTargetReadyChannel } from "../../../common/product-navigation/target-channel";
import hostedClusterIdInjectable from "../../cluster-frame-context/hosted-cluster-id.injectable";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";

const productNavigationTargetReadyInjectable = getInjectable({
  id: "product-navigation-target-ready",
  instantiate: (di) => ({
    run: () => {
      if (!di.inject(currentlyInClusterFrameInjectable)) {
        return;
      }

      const clusterId = di.inject(hostedClusterIdInjectable);
      const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

      sendMessageToChannel(productNavigationTargetReadyChannel, clusterId);
    },
  }),
  injectionToken: onLoadOfApplicationInjectionToken,
});

export default productNavigationTargetReadyInjectable;
