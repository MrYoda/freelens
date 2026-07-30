/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { sendMessageToChannelInjectionToken } from "@freelensapp/messaging";
import { showErrorNotificationInjectable } from "@freelensapp/notifications";
import { getInjectable } from "@ogre-tools/injectable";
import { isKubernetesCluster, KubernetesCluster } from "../../../common/catalog-entities/kubernetes-cluster";
import navigateToClusterViewInjectable from "../../../common/front-end-routing/routes/cluster-view/navigate-to-cluster-view.injectable";
import { productNavigationDebug } from "../../../common/product-navigation/debug";
import { productNavigationTargetChannel } from "../../../common/product-navigation/target-channel";
import catalogEntityRegistryInjectable from "../../api/catalog/entity/registry.injectable";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

import type { ProductNavigationComponent } from "../../../features/user-preferences/common/preferences-helpers";

export type NavigateToProductTarget = (component: ProductNavigationComponent, configuredClusterId: string) => void;

const navigateToProductTargetInjectable = getInjectable({
  id: "navigate-to-product-target",

  instantiate: (di): NavigateToProductTarget => {
    const catalogEntityRegistry = di.inject(catalogEntityRegistryInjectable);
    const navigateToClusterView = di.inject(navigateToClusterViewInjectable);
    const showErrorNotification = di.inject(showErrorNotificationInjectable);
    const sendMessageToChannel = di.inject(sendMessageToChannelInjectionToken);

    const resolveClusterId = (configuredClusterId: string) => {
      const directEntity = catalogEntityRegistry.getById(configuredClusterId);

      if (directEntity && isKubernetesCluster(directEntity)) {
        return directEntity.getId();
      }

      const clusters = catalogEntityRegistry.getItemsForApiKind<KubernetesCluster>(
        KubernetesCluster.apiVersion,
        KubernetesCluster.kind,
      );

      const matchedCluster = clusters.find(
        (cluster) => cluster.getId() === configuredClusterId || cluster.getName() === configuredClusterId,
      );

      return matchedCluster?.getId();
    };

    return (component, configuredClusterId) => {
      const clusterId = resolveClusterId(configuredClusterId);

      if (!clusterId) {
        productNavigationDebug("root-renderer", "target-cluster-not-found");
        showErrorNotification(`Cannot find Kubernetes cluster "${configuredClusterId}"`);

        return;
      }

      window.localStorage.setItem(getSelectedProductNavigationNamespaceStorageKey(clusterId), component.namespace);
      productNavigationDebug("root-renderer", "target-pending-stored", {
        hasClusterId: Boolean(clusterId),
        hasNamespace: Boolean(component.namespace),
      });
      // An already loaded cluster frame will not announce readiness again. Send
      // immediately so the main-process frame registry can deliver to it. For a
      // new frame this first attempt is safely ignored and the readiness
      // handshake retries it after the listener has started.
      sendMessageToChannel(productNavigationTargetChannel, { clusterId, namespace: component.namespace });
      productNavigationDebug("root-renderer", "pending-target-sent-immediately");
      navigateToClusterView(clusterId);
      productNavigationDebug("root-renderer", "cluster-navigation-requested");
    };
  },
});

export default navigateToProductTargetInjectable;
