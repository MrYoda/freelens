/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { showErrorNotificationInjectable } from "@freelensapp/notifications";
import { getInjectable } from "@ogre-tools/injectable";
import {
  isKubernetesCluster,
  KubernetesCluster,
} from "../../../common/catalog-entities/kubernetes-cluster";
import navigateToClusterViewInjectable from "../../../common/front-end-routing/routes/cluster-view/navigate-to-cluster-view.injectable";
import catalogEntityRegistryInjectable from "../../api/catalog/entity/registry.injectable";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

import type {
  ProductNavigationComponent,
  ProductNavigationTarget,
} from "../../../features/user-preferences/common/preferences-helpers";

export type NavigateToProductTarget = (
  component: ProductNavigationComponent,
  target: ProductNavigationTarget,
) => void;

const navigateToProductTargetInjectable = getInjectable({
  id: "navigate-to-product-target",

  instantiate: (di): NavigateToProductTarget => {
    const catalogEntityRegistry = di.inject(catalogEntityRegistryInjectable);
    const navigateToClusterView = di.inject(navigateToClusterViewInjectable);
    const showErrorNotification = di.inject(showErrorNotificationInjectable);

    const resolveClusterId = (target: ProductNavigationTarget) => {
      const directEntity = catalogEntityRegistry.getById(target.clusterId);

      if (directEntity && isKubernetesCluster(directEntity)) {
        return directEntity.getId();
      }

      const clusters = catalogEntityRegistry.getItemsForApiKind<KubernetesCluster>(
        KubernetesCluster.apiVersion,
        KubernetesCluster.kind,
      );

      const matchedCluster = clusters.find(
        (cluster) =>
          cluster.getId() === target.clusterId ||
          cluster.getName() === target.clusterId ||
          cluster.getName() === target.clusterName,
      );

      return matchedCluster?.getId();
    };

    return (component, target) => {
      const clusterId = resolveClusterId(target);

      if (!clusterId) {
        showErrorNotification(`Cannot find Kubernetes cluster "${target.clusterName ?? target.clusterId}"`);

        return;
      }

      window.localStorage.setItem(
        getSelectedProductNavigationNamespaceStorageKey(clusterId),
        component.namespace,
      );
      navigateToClusterView(clusterId);
    };
  },
});

export default navigateToProductTargetInjectable;
