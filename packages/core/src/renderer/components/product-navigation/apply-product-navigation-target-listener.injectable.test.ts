/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import navigateToPodsInjectable from "../../../common/front-end-routing/routes/cluster/workloads/pods/navigate-to-pods.injectable";
import { productNavigationTargetAppliedChannel } from "../../../common/product-navigation/target-channel";
import selectedNamespacesStorageInjectable from "../../../features/namespace-filtering/renderer/storage.injectable";
import hostedClusterIdInjectable from "../../cluster-frame-context/hosted-cluster-id.injectable";
import { getDiForUnitTesting } from "../../getDiForUnitTesting";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
import applyProductNavigationTargetListenerInjectable from "./apply-product-navigation-target-listener.injectable";

const matchingClusterId = "matching-cluster-id";
const otherClusterId = "other-cluster-id";
const targetNamespace = "target-namespace";

describe("applyProductNavigationTargetListenerInjectable", () => {
  it("selects the namespace and opens pods in the matching cluster frame", () => {
    const di = getDiForUnitTesting();
    const setSelectedNamespaces = jest.fn();
    const navigateToPods = jest.fn();
    const sendMessageToChannel = jest.fn();

    di.override(currentlyInClusterFrameInjectable, () => true);
    di.override(hostedClusterIdInjectable, () => matchingClusterId);
    di.override(selectedNamespacesStorageInjectable, () => ({ set: setSelectedNamespaces }) as never);
    di.override(navigateToPodsInjectable, () => navigateToPods);
    di.override(sendMessageToChannelInjectionToken, () => sendMessageToChannel);

    const listener = di.inject(applyProductNavigationTargetListenerInjectable);

    listener.handler({ clusterId: matchingClusterId, namespace: targetNamespace });

    expect(setSelectedNamespaces).toHaveBeenCalledWith([targetNamespace]);
    expect(navigateToPods).toHaveBeenCalledTimes(1);
    expect(sendMessageToChannel).toHaveBeenCalledWith(productNavigationTargetAppliedChannel, matchingClusterId);
  });

  it("ignores targets intended for another cluster frame", () => {
    const di = getDiForUnitTesting();
    const setSelectedNamespaces = jest.fn();
    const navigateToPods = jest.fn();

    di.override(currentlyInClusterFrameInjectable, () => true);
    di.override(hostedClusterIdInjectable, () => matchingClusterId);
    di.override(selectedNamespacesStorageInjectable, () => ({ set: setSelectedNamespaces }) as never);
    di.override(navigateToPodsInjectable, () => navigateToPods);
    di.override(sendMessageToChannelInjectionToken, () => jest.fn());

    const listener = di.inject(applyProductNavigationTargetListenerInjectable);

    listener.handler({ clusterId: otherClusterId, namespace: targetNamespace });

    expect(setSelectedNamespaces).not.toHaveBeenCalled();
    expect(navigateToPods).not.toHaveBeenCalled();
  });
});
