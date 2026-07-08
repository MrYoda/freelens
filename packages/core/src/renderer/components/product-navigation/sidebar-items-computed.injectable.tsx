/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { sidebarItemInjectionToken } from "@freelensapp/cluster-sidebar";
import { Icon } from "@freelensapp/icon";
import { getInjectable } from "@ogre-tools/injectable";
import { noop } from "lodash/fp";
import { computed } from "mobx";
import React from "react";
import navigateToClusterViewInjectable from "../../../common/front-end-routing/routes/cluster-view/navigate-to-cluster-view.injectable";
import userPreferencesStateInjectable from "../../../features/user-preferences/common/state.injectable";
import selectedNamespacesStorageInjectable from "../../../features/namespace-filtering/renderer/storage.injectable";
import hostedClusterIdInjectable from "../../cluster-frame-context/hosted-cluster-id.injectable";
import productNavigationSidebarItemInjectable from "./sidebar-item.injectable";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

import type { SidebarItemRegistration } from "@freelensapp/cluster-sidebar";
import type {
  ProductNavigationComponent,
  ProductNavigationTarget,
} from "../../../features/user-preferences/common/preferences-helpers";

const sidebarItemPrefix = "sidebar-item-product-navigation";

const idPart = (value: string) => encodeURIComponent(value);

const getProductId = (productId: string) => `${sidebarItemPrefix}/product/${idPart(productId)}`;

const getServiceId = (productId: string, serviceId: string) =>
  `${getProductId(productId)}/service/${idPart(serviceId)}`;

const getComponentId = (productId: string, serviceId: string, componentId: string) =>
  `${getServiceId(productId, serviceId)}/component/${idPart(componentId)}`;

const getTargetId = (
  productId: string,
  serviceId: string,
  componentId: string,
  target: ProductNavigationTarget,
  targetIndex: number,
) => `${getComponentId(productId, serviceId, componentId)}/target/${idPart(target.clusterId)}/${targetIndex}`;

const getTargetTitle = (component: ProductNavigationComponent, target: ProductNavigationTarget) =>
  `${target.clusterName ?? target.clusterId} / ${component.namespace}`;

const productNavigationSidebarItemsComputedInjectable = getInjectable({
  id: "product-navigation-sidebar-items-computed",

  instantiate: (di) => {
    const userPreferences = di.inject(userPreferencesStateInjectable);
    const navigateToClusterView = di.inject(navigateToClusterViewInjectable);
    const selectedNamespacesStorage = di.inject(selectedNamespacesStorageInjectable);
    const hostedClusterId = di.inject(hostedClusterIdInjectable);

    const navigateToTarget = (component: ProductNavigationComponent, target: ProductNavigationTarget) => {
      if (target.clusterId === hostedClusterId) {
        selectedNamespacesStorage.set([component.namespace]);

        return;
      }

      window.localStorage.setItem(
        getSelectedProductNavigationNamespaceStorageKey(target.clusterId),
        component.namespace,
      );
      navigateToClusterView(target.clusterId);
    };

    return computed(() =>
      (userPreferences.productNavigation?.products ?? []).flatMap((product, productIndex) => {
        const productSidebarItem = getInjectable({
          id: getProductId(product.id),
          instantiate: (): SidebarItemRegistration => ({
            parentId: productNavigationSidebarItemInjectable.id,
            title: product.name,
            onClick: noop,
            orderNumber: productIndex,
          }),
          injectionToken: sidebarItemInjectionToken,
        });

        const serviceSidebarItems = product.services.flatMap((service, serviceIndex) => {
          const serviceSidebarItem = getInjectable({
            id: getServiceId(product.id, service.id),
            instantiate: (): SidebarItemRegistration => ({
              parentId: productSidebarItem.id,
              title: service.name,
              onClick: noop,
              orderNumber: serviceIndex,
            }),
            injectionToken: sidebarItemInjectionToken,
          });

          const componentSidebarItems = service.components.flatMap((component, componentIndex) => {
            const componentSidebarItem = getInjectable({
              id: getComponentId(product.id, service.id, component.id),
              instantiate: (): SidebarItemRegistration => ({
                parentId: serviceSidebarItem.id,
                title: `${component.name} (${component.targets.length})`,
                onClick: noop,
                orderNumber: componentIndex,
              }),
              injectionToken: sidebarItemInjectionToken,
            });

            const targetSidebarItems = component.targets.map((target, targetIndex) =>
              getInjectable({
                id: getTargetId(product.id, service.id, component.id, target, targetIndex),
                instantiate: (): SidebarItemRegistration => ({
                  parentId: componentSidebarItem.id,
                  title: getTargetTitle(component, target),
                  getIcon: () => (
                    <Icon material={target.clusterId === hostedClusterId ? "my_location" : "open_in_new"} />
                  ),
                  onClick: () => navigateToTarget(component, target),
                  orderNumber: targetIndex,
                }),
                injectionToken: sidebarItemInjectionToken,
              }),
            );

            return [componentSidebarItem, ...targetSidebarItems];
          });

          return [serviceSidebarItem, ...componentSidebarItems];
        });

        return [productSidebarItem, ...serviceSidebarItems];
      }),
    );
  },
});

export default productNavigationSidebarItemsComputedInjectable;
