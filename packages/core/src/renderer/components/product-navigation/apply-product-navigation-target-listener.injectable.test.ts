/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import navigateToPodsInjectable from "../../../common/front-end-routing/routes/cluster/workloads/pods/navigate-to-pods.injectable";
import selectedNamespacesStorageInjectable from "../../../features/namespace-filtering/renderer/storage.injectable";
import { getDiForUnitTesting } from "../../getDiForUnitTesting";
import hostedClusterIdInjectable from "../../cluster-frame-context/hosted-cluster-id.injectable";
import currentlyInClusterFrameInjectable from "../../routes/currently-in-cluster-frame.injectable";
import applyProductNavigationTargetListenerInjectable from "./apply-product-navigation-target-listener.injectable";

describe("applyProductNavigationTargetListenerInjectable", () => {
  it("selects the namespace and opens pods in the matching cluster frame", () => {
    const di = getDiForUnitTesting();
    const setSelectedNamespaces = jest.fn();
    const navigateToPods = jest.fn();

    di.override(currentlyInClusterFrameInjectable, () => true);
    di.override(hostedClusterIdInjectable, () => "cluster-1");
    di.override(selectedNamespacesStorageInjectable, () => ({ set: setSelectedNamespaces }) as never);
    di.override(navigateToPodsInjectable, () => navigateToPods);

    const listener = di.inject(applyProductNavigationTargetListenerInjectable);

    listener.handler({ clusterId: "cluster-1", namespace: "payments" });

    expect(setSelectedNamespaces).toHaveBeenCalledWith(["payments"]);
    expect(navigateToPods).toHaveBeenCalledTimes(1);
  });

  it("ignores targets intended for another cluster frame", () => {
    const di = getDiForUnitTesting();
    const setSelectedNamespaces = jest.fn();
    const navigateToPods = jest.fn();

    di.override(currentlyInClusterFrameInjectable, () => true);
    di.override(hostedClusterIdInjectable, () => "cluster-1");
    di.override(selectedNamespacesStorageInjectable, () => ({ set: setSelectedNamespaces }) as never);
    di.override(navigateToPodsInjectable, () => navigateToPods);

    const listener = di.inject(applyProductNavigationTargetListenerInjectable);

    listener.handler({ clusterId: "cluster-2", namespace: "payments" });

    expect(setSelectedNamespaces).not.toHaveBeenCalled();
    expect(navigateToPods).not.toHaveBeenCalled();
  });
});
