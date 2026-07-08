/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { Button } from "@freelensapp/button";
import { withInjectables } from "@ogre-tools/injectable-react";
import { observer } from "mobx-react";
import React from "react";
import userPreferencesStateInjectable from "../../../features/user-preferences/common/state.injectable";
import navigateToProductTargetInjectable from "./navigate-to-product-target.injectable";
import styles from "./product-navigation-page.module.scss";

import type { UserPreferencesState } from "../../../features/user-preferences/common/state.injectable";
import type { NavigateToProductTarget } from "./navigate-to-product-target.injectable";

interface Dependencies {
  userPreferences: UserPreferencesState;
  navigateToProductTarget: NavigateToProductTarget;
}

const NonInjectedProductNavigationPage = observer(({ userPreferences, navigateToProductTarget }: Dependencies) => {
  const products = userPreferences.productNavigation?.products ?? [];

  return (
    <div className={styles.page} data-testid="product-navigation-page">
      <header className={styles.header}>
        <h1>Products</h1>
        <p>Select a product component target to connect to its cluster and namespace.</p>
      </header>

      {products.length === 0 && (
        <p className={styles.empty}>
          No products configured. Add product navigation JSON in Preferences → Application.
        </p>
      )}

      {products.map((product) => (
        <section className={styles.product} key={product.id}>
          <div className={styles.productTitle}>{product.name}</div>
          <div className={styles.children}>
            {product.services.map((service) => (
              <section className={styles.service} key={service.id}>
                <div className={styles.serviceTitle}>{service.name}</div>
                <div className={styles.children}>
                  {service.components.map((component) => (
                    <section className={styles.component} key={component.id}>
                      <div className={styles.componentTitle}>
                        {component.name} · namespace {component.namespace}
                      </div>
                      <div className={styles.targets}>
                        {component.targets.map((target) => (
                          <Button
                            key={`${target.clusterId}:${target.clusterName ?? ""}`}
                            label={target.clusterName ?? target.clusterId}
                            onClick={() => navigateToProductTarget(component, target)}
                          />
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
});

export const ProductNavigationPage = withInjectables<Dependencies>(NonInjectedProductNavigationPage, {
  getProps: (di) => ({
    userPreferences: di.inject(userPreferencesStateInjectable),
    navigateToProductTarget: di.inject(navigateToProductTargetInjectable),
  }),
});
