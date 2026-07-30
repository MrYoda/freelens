/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { Button } from "@freelensapp/button";
import { withInjectables } from "@ogre-tools/injectable-react";
import { observer } from "mobx-react";
import React from "react";
import userPreferencesStateInjectable from "../../../features/user-preferences/common/state.injectable";
import { Checkbox } from "../checkbox";
import { Input } from "../input";
import navigateToProductTargetInjectable from "./navigate-to-product-target.injectable";
import styles from "./product-navigation-page.module.scss";

import type { UserPreferencesState } from "../../../features/user-preferences/common/state.injectable";
import type { NavigateToProductTarget } from "./navigate-to-product-target.injectable";

interface Dependencies {
  userPreferences: UserPreferencesState;
  navigateToProductTarget: NavigateToProductTarget;
}

const NonInjectedProductNavigationPage = observer(({ userPreferences, navigateToProductTarget }: Dependencies) => {
  const navigation = userPreferences.productNavigation;
  const [filter, setFilter] = React.useState("");
  const [showHidden, setShowHidden] = React.useState(false);
  const query = filter.trim().toLocaleLowerCase();
  const clustersById = new Map(navigation.clusters.map((cluster) => [cluster.id, cluster]));
  const productsById = new Map(navigation.products.map((product) => [product.id, product]));

  const isHidden = (serviceId: string, componentId: string) =>
    navigation.hidden.services[serviceId]?.components.includes(componentId) ?? false;

  const setHidden = (serviceId: string, componentId: string, hidden: boolean) => {
    const hiddenComponents = navigation.hidden.services[serviceId]?.components ?? [];
    const components = hidden
      ? [...new Set([...hiddenComponents, componentId])]
      : hiddenComponents.filter((id) => id !== componentId);
    const services = { ...navigation.hidden.services };

    if (components.length > 0) {
      services[serviceId] = { components };
    } else {
      delete services[serviceId];
    }

    userPreferences.productNavigation = { ...navigation, hidden: { services } };
  };

  const visibleServices = navigation.services
    .map((service) => {
      const product = service.productId ? productsById.get(service.productId) : undefined;
      const components = service.components.filter((component) => {
        const hidden = isHidden(service.id, component.id);

        if (hidden && !showHidden) {
          return false;
        }

        if (!query) {
          return true;
        }

        const clusterTerms = component.clusters.flatMap((clusterId) => {
          const cluster = clustersById.get(clusterId);

          return [clusterId, cluster?.name];
        });
        const terms = [
          service.id,
          service.name,
          product?.id,
          product?.name,
          component.id,
          component.name,
          component.namespace,
          ...clusterTerms,
        ];

        return terms.some((term) => term?.toLocaleLowerCase().includes(query));
      });

      return { service, components };
    })
    .filter(({ components }) => components.length > 0);
  const componentCount = visibleServices.reduce((total, { components }) => total + components.length, 0);

  return (
    <div className={styles.page} data-testid="product-navigation-page">
      <header className={styles.header}>
        <div>
          <h1>Products</h1>
          <p>Select a cluster to open the component namespace.</p>
        </div>
        <Checkbox label="Show hidden" value={showHidden} onChange={setShowHidden} />
      </header>

      <Input
        className={styles.filter}
        data-testid="product-navigation-filter"
        iconLeft="search"
        onChange={setFilter}
        placeholder="Filter services, components, namespaces, products, or clusters"
        value={filter}
      />

      {componentCount === 0 ? (
        <p className={styles.empty}>
          {navigation.services.length === 0
            ? "No services configured. Add product navigation JSON in Preferences → Application."
            : "No components match the current filters."}
        </p>
      ) : (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Service</th>
              <th>Component</th>
              <th>Namespace and clusters</th>
              <th>Hidden</th>
            </tr>
          </thead>
          <tbody>
            {visibleServices.flatMap(({ service, components }) =>
              components.map((component, componentIndex) => {
                const hidden = isHidden(service.id, component.id);

                return (
                  <tr className={hidden ? styles.hidden : undefined} key={`${service.id}:${component.id}`}>
                    {componentIndex === 0 && <td rowSpan={components.length}>{service.name}</td>}
                    <td>{component.name}</td>
                    <td>
                      <div className={styles.namespace}>{component.namespace}</div>
                      <div className={styles.targets}>
                        {component.clusters.map((clusterId) => (
                          <Button
                            key={clusterId}
                            label={clustersById.get(clusterId)?.name ?? clusterId}
                            onClick={() => navigateToProductTarget(component, clusterId)}
                          />
                        ))}
                      </div>
                    </td>
                    <td>
                      <Checkbox
                        label="Hide"
                        value={hidden}
                        onChange={(value) => setHidden(service.id, component.id, value)}
                      />
                    </td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      )}
    </div>
  );
});

export const ProductNavigationPage = withInjectables<Dependencies>(NonInjectedProductNavigationPage, {
  getProps: (di) => ({
    userPreferences: di.inject(userPreferencesStateInjectable),
    navigateToProductTarget: di.inject(navigateToProductTargetInjectable),
  }),
});
