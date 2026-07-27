/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { getDiForUnitTesting } from "../../getDiForUnitTesting";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
import { productNavigationTargetChannel } from "./product-navigation-target-channel";
import sendPendingProductNavigationTargetListenerInjectable from "./send-pending-product-navigation-target-listener.injectable";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

describe("sendPendingProductNavigationTargetListenerInjectable", () => {
  it("sends a pending target after its cluster frame becomes visible", () => {
    const di = getDiForUnitTesting();
    const sendMessageToChannel = jest.fn();
    const storageKey = getSelectedProductNavigationNamespaceStorageKey("cluster-1");

    di.override(currentlyInClusterFrameInjectable, () => false);
    di.override(sendMessageToChannelInjectionToken, () => sendMessageToChannel);
    window.localStorage.setItem(storageKey, "payments");

    const listener = di.inject(sendPendingProductNavigationTargetListenerInjectable);

    listener.handler("cluster-1");

    expect(sendMessageToChannel).toHaveBeenCalledWith(productNavigationTargetChannel, {
      clusterId: "cluster-1",
      namespace: "payments",
    });
    expect(window.localStorage.getItem(storageKey)).toBeNull();
  });
});
