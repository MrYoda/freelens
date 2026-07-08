/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { Button } from "@freelensapp/button";
import { showSuccessNotificationInjectable } from "@freelensapp/notifications";
import { withInjectables } from "@ogre-tools/injectable-react";
import { observer } from "mobx-react";
import React from "react";
import { SubTitle } from "../../../../../../extensions/renderer-api/components";
import { Input } from "../../../../../../renderer/components/input";
import { normalizeProductNavigationPreferences } from "../../../../../user-preferences/common/preferences-helpers";
import userPreferencesStateInjectable from "../../../../../user-preferences/common/state.injectable";
import styles from "./product-navigation-preference.module.scss";

import type { ShowNotification } from "@freelensapp/notifications";
import type { ProductNavigationPreferences } from "../../../../../user-preferences/common/preferences-helpers";
import type { UserPreferencesState } from "../../../../../user-preferences/common/state.injectable";

interface Dependencies {
  userPreferences: UserPreferencesState;
  showSuccessNotification: ShowNotification;
}

interface ValidationResult {
  errors: string[];
  value?: ProductNavigationPreferences;
}

const formatProductNavigation = (value: ProductNavigationPreferences) => JSON.stringify(value, null, 2);

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isNonEmptyString = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

const validateUniqueId = (ids: Set<string>, id: string, path: string, errors: string[]) => {
  if (ids.has(id)) {
    errors.push(`Duplicate id \"${id}\" at ${path}`);
  }

  ids.add(id);
};

const parseProductNavigation = (json: string): ValidationResult => {
  let parsed: unknown;

  try {
    parsed = JSON.parse(json);
  } catch (error) {
    return {
      errors: [error instanceof Error ? error.message : "Invalid JSON"],
    };
  }

  const errors: string[] = [];

  if (!isObject(parsed)) {
    return { errors: ["Root value must be an object"] };
  }

  if (!Array.isArray(parsed.products)) {
    return { errors: ['Root field "products" must be an array'] };
  }

  const productIds = new Set<string>();

  parsed.products.forEach((product, productIndex) => {
    const productPath = `products[${productIndex}]`;

    if (!isObject(product)) {
      errors.push(`${productPath} must be an object`);

      return;
    }

    if (!isNonEmptyString(product.id)) {
      errors.push(`${productPath}.id must be a non-empty string`);
    } else {
      validateUniqueId(productIds, product.id, productPath, errors);
    }

    if (!isNonEmptyString(product.name)) {
      errors.push(`${productPath}.name must be a non-empty string`);
    }

    if (!Array.isArray(product.services)) {
      errors.push(`${productPath}.services must be an array`);

      return;
    }

    const serviceIds = new Set<string>();

    product.services.forEach((service, serviceIndex) => {
      const servicePath = `${productPath}.services[${serviceIndex}]`;

      if (!isObject(service)) {
        errors.push(`${servicePath} must be an object`);

        return;
      }

      if (!isNonEmptyString(service.id)) {
        errors.push(`${servicePath}.id must be a non-empty string`);
      } else {
        validateUniqueId(serviceIds, service.id, servicePath, errors);
      }

      if (!isNonEmptyString(service.name)) {
        errors.push(`${servicePath}.name must be a non-empty string`);
      }

      if (!Array.isArray(service.components)) {
        errors.push(`${servicePath}.components must be an array`);

        return;
      }

      const componentIds = new Set<string>();

      service.components.forEach((component, componentIndex) => {
        const componentPath = `${servicePath}.components[${componentIndex}]`;

        if (!isObject(component)) {
          errors.push(`${componentPath} must be an object`);

          return;
        }

        if (!isNonEmptyString(component.id)) {
          errors.push(`${componentPath}.id must be a non-empty string`);
        } else {
          validateUniqueId(componentIds, component.id, componentPath, errors);
        }

        if (!isNonEmptyString(component.name)) {
          errors.push(`${componentPath}.name must be a non-empty string`);
        }

        if (!isNonEmptyString(component.namespace)) {
          errors.push(`${componentPath}.namespace must be a non-empty string`);
        }

        if (!Array.isArray(component.targets)) {
          errors.push(`${componentPath}.targets must be an array`);

          return;
        }

        const targetClusterIds = new Set<string>();

        component.targets.forEach((target, targetIndex) => {
          const targetPath = `${componentPath}.targets[${targetIndex}]`;

          if (!isObject(target)) {
            errors.push(`${targetPath} must be an object`);

            return;
          }

          if (!isNonEmptyString(target.clusterId)) {
            errors.push(`${targetPath}.clusterId must be a non-empty string`);
          } else {
            validateUniqueId(targetClusterIds, target.clusterId, targetPath, errors);
          }

          if (target.clusterName !== undefined && typeof target.clusterName !== "string") {
            errors.push(`${targetPath}.clusterName must be a string when provided`);
          }
        });
      });
    });
  });

  if (errors.length > 0) {
    return { errors };
  }

  return {
    errors: [],
    value: normalizeProductNavigationPreferences(parsed as Partial<ProductNavigationPreferences>),
  };
};

const getSummary = (value: ProductNavigationPreferences) => {
  const serviceCount = value.products.reduce((sum, product) => sum + product.services.length, 0);
  const componentCount = value.products.reduce(
    (sum, product) => sum + product.services.reduce((serviceSum, service) => serviceSum + service.components.length, 0),
    0,
  );
  const targetCount = value.products.reduce(
    (sum, product) =>
      sum +
      product.services.reduce(
        (serviceSum, service) =>
          serviceSum +
          service.components.reduce((componentSum, component) => componentSum + component.targets.length, 0),
        0,
      ),
    0,
  );

  return [
    `${value.products.length} products`,
    `${serviceCount} services`,
    `${componentCount} components`,
    `${targetCount} targets`,
  ].join(", ");
};

const NonInjectedProductNavigationPreference = observer(
  ({ userPreferences, showSuccessNotification }: Dependencies) => {
    const storedJson = formatProductNavigation(userPreferences.productNavigation ?? { products: [] });
    const [draft, setDraft] = React.useState(storedJson);
    const validation = React.useMemo(() => parseProductNavigation(draft), [draft]);
    const hasChanges = draft !== storedJson;

    React.useEffect(() => {
      if (!hasChanges) {
        setDraft(storedJson);
      }
    }, [hasChanges, storedJson]);

    const applyChanges = () => {
      if (!validation.value) {
        return;
      }

      userPreferences.productNavigation = validation.value;
      setDraft(formatProductNavigation(validation.value));
      showSuccessNotification("Product navigation settings have been updated");
    };

    const resetChanges = () => setDraft(storedJson);

    const copyJson = async () => {
      await navigator.clipboard.writeText(storedJson);
      showSuccessNotification("Product navigation JSON has been copied to clipboard");
    };

    return (
      <section id="product-navigation">
        <SubTitle title="Product navigation" />
        <p className={styles.hint}>
          Configure the product → service → component hierarchy used by the Products cluster sidebar section.
        </p>
        <Input
          className={styles.editor}
          data-testid="product-navigation-json-editor"
          dirty
          maxRows={24}
          multiLine
          onChange={setDraft}
          value={draft}
        />
        <div className={styles.actions}>
          <Button disabled={!hasChanges || validation.errors.length > 0} label="Apply" primary onClick={applyChanges} />
          <Button disabled={!hasChanges} label="Reset" onClick={resetChanges} />
          <Button label="Copy JSON" onClick={copyJson} />
        </div>
        {validation.errors.length > 0 && (
          <ul className={styles.errorList} data-testid="product-navigation-validation-errors">
            {validation.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}
        {validation.value && (
          <div className={styles.preview} data-testid="product-navigation-preview">
            <strong>Preview:</strong> {getSummary(validation.value)}
            <ul className={styles.previewTree}>
              {validation.value.products.map((product) => (
                <li key={product.id}>
                  {product.name}
                  <ul>
                    {product.services.map((service) => (
                      <li key={service.id}>
                        {service.name}
                        <ul>
                          {service.components.map((component) => (
                            <li key={component.id}>
                              {component.name} ({component.namespace}, {component.targets.length} targets)
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    );
  },
);

export const ProductNavigationPreference = withInjectables<Dependencies>(NonInjectedProductNavigationPreference, {
  getProps: (di) => ({
    userPreferences: di.inject(userPreferencesStateInjectable),
    showSuccessNotification: di.inject(showSuccessNotificationInjectable),
  }),
});
