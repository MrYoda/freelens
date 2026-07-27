/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { productNavigationTargetChannel } from "../../../common/product-navigation/target-channel";
import { getDiForUnitTesting } from "../../getDiForUnitTesting";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
import sendPendingProductNavigationTargetListenerInjectable from "./send-pending-product-navigation-target-listener.injectable";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

describe("sendPendingProductNavigationTargetListenerInjectable", () => {
  const clusterId = "target-cluster-id";
  const namespace = "target-namespace";

  it("sends a pending target after its cluster frame becomes visible", () => {
    const di = getDiForUnitTesting();
    const sendMessageToChannel = jest.fn();
    const storageKey = getSelectedProductNavigationNamespaceStorageKey(clusterId);

    di.override(currentlyInClusterFrameInjectable, () => false);
    di.override(sendMessageToChannelInjectionToken, () => sendMessageToChannel);
    window.localStorage.setItem(storageKey, namespace);

    const listener = di.inject(sendPendingProductNavigationTargetListenerInjectable);

    listener.handler(clusterId);

    expect(sendMessageToChannel).toHaveBeenCalledWith(productNavigationTargetChannel, {
      clusterId,
      namespace,
    });
    expect(window.localStorage.getItem(storageKey)).toBe(namespace);
  });
});
