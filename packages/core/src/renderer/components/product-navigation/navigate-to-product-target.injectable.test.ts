/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { showErrorNotificationInjectable } from "@freelensapp/notifications";
import { KubernetesCluster } from "../../../common/catalog-entities/kubernetes-cluster";
import navigateToClusterViewInjectable from "../../../common/front-end-routing/routes/cluster-view/navigate-to-cluster-view.injectable";
import { productNavigationTargetChannel } from "../../../common/product-navigation/target-channel";
import catalogEntityRegistryInjectable from "../../api/catalog/entity/registry.injectable";
import { getDiForUnitTesting } from "../../getDiForUnitTesting";
import navigateToProductTargetInjectable from "./navigate-to-product-target.injectable";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

const clusterId = "target-cluster-id";
const namespace = "target-namespace";

describe("navigateToProductTargetInjectable", () => {
  it("sends the target immediately for an already loaded cluster frame", () => {
    const di = getDiForUnitTesting();
    const sendMessageToChannel = jest.fn();
    const navigateToClusterView = jest.fn();
    const cluster = new KubernetesCluster({
      metadata: { uid: clusterId, name: "Target cluster", source: "test", labels: {} },
      spec: { kubeconfigPath: "", kubeconfigContext: "" },
      status: { phase: "connected" },
    });

    di.override(catalogEntityRegistryInjectable, () => ({ getById: () => cluster }) as never);
    di.override(sendMessageToChannelInjectionToken, () => sendMessageToChannel);
    di.override(navigateToClusterViewInjectable, () => navigateToClusterView);
    di.override(showErrorNotificationInjectable, () => jest.fn());

    const navigateToProductTarget = di.inject(navigateToProductTargetInjectable);

    navigateToProductTarget({ id: "component", name: "Component", namespace, targets: [] }, { clusterId });

    expect(window.localStorage.getItem(getSelectedProductNavigationNamespaceStorageKey(clusterId))).toBe(namespace);
    expect(sendMessageToChannel).toHaveBeenCalledWith(productNavigationTargetChannel, { clusterId, namespace });
    expect(sendMessageToChannel.mock.invocationCallOrder[0]).toBeLessThan(
      navigateToClusterView.mock.invocationCallOrder[0],
    );
    expect(navigateToClusterView).toHaveBeenCalledWith(clusterId);
  });
});
