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

export const parseProductNavigation = (json: string): ValidationResult => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (error) {
    return { errors: [error instanceof Error ? error.message : "Invalid JSON"] };
  }
  if (!isObject(parsed)) return { errors: ["Root value must be an object"] };

  const errors: string[] = [];
  const collections = new Map<string, Set<string>>();
  for (const field of ["clusters", "products", "services"] as const) {
    const values = parsed[field];
    const ids = new Set<string>();
    collections.set(field, ids);
    if (!Array.isArray(values)) {
      errors.push('Root field "' + field + '" must be an array');
      continue;
    }
    values.forEach((value, index) => {
      const path = field + "[" + index + "]";
      if (!isObject(value)) {
        errors.push(path + " must be an object");
        return;
      }
      if (!isNonEmptyString(value.id)) errors.push(path + ".id must be a non-empty string");
      else validateUniqueId(ids, value.id, path, errors);
      if (!isNonEmptyString(value.name)) errors.push(path + ".name must be a non-empty string");
    });
  }

  const componentsByService = new Map<string, Set<string>>();
  if (Array.isArray(parsed.services)) {
    parsed.services.forEach((service, serviceIndex) => {
      if (!isObject(service)) return;
      const path = "services[" + serviceIndex + "]";
      if (
        service.productId !== undefined &&
        (!isNonEmptyString(service.productId) || !collections.get("products")?.has(service.productId))
      ) {
        errors.push(path + ".productId must reference an existing product");
      }
      if (!Array.isArray(service.components)) {
        errors.push(path + ".components must be an array");
        return;
      }
      const componentIds = new Set<string>();
      if (isNonEmptyString(service.id)) componentsByService.set(service.id, componentIds);
      service.components.forEach((component, componentIndex) => {
        const componentPath = path + ".components[" + componentIndex + "]";
        if (!isObject(component)) {
          errors.push(componentPath + " must be an object");
          return;
        }
        if (!isNonEmptyString(component.id)) errors.push(componentPath + ".id must be a non-empty string");
        else validateUniqueId(componentIds, component.id, componentPath, errors);
        if (!isNonEmptyString(component.name)) errors.push(componentPath + ".name must be a non-empty string");
        if (!isNonEmptyString(component.namespace))
          errors.push(componentPath + ".namespace must be a non-empty string");
        if (!Array.isArray(component.clusters)) {
          errors.push(componentPath + ".clusters must be an array");
          return;
        }
        const clusterIds = new Set<string>();
        component.clusters.forEach((clusterId, clusterIndex) => {
          const clusterPath = componentPath + ".clusters[" + clusterIndex + "]";
          if (!isNonEmptyString(clusterId) || !collections.get("clusters")?.has(clusterId)) {
            errors.push(clusterPath + " must reference an existing cluster");
          } else {
            validateUniqueId(clusterIds, clusterId, clusterPath, errors);
          }
        });
      });
    });
  }

  if (!isObject(parsed.hidden) || !isObject(parsed.hidden.services)) {
    errors.push('Root field "hidden.services" must be an object');
  } else {
    Object.entries(parsed.hidden.services).forEach(([serviceId, hiddenService]) => {
      if (!collections.get("services")?.has(serviceId)) {
        errors.push("hidden.services." + serviceId + " must reference an existing service");
      }
      if (!isObject(hiddenService) || !Array.isArray(hiddenService.components)) {
        errors.push("hidden.services." + serviceId + ".components must be an array");
        return;
      }
      hiddenService.components.forEach((componentId, index) => {
        if (!isNonEmptyString(componentId) || !componentsByService.get(serviceId)?.has(componentId)) {
          errors.push("hidden.services." + serviceId + ".components[" + index + "] must reference a component");
        }
      });
    });
  }

  return errors.length
    ? { errors }
    : { errors: [], value: normalizeProductNavigationPreferences(parsed as Partial<ProductNavigationPreferences>) };
};

const getSummary = (value: ProductNavigationPreferences) => {
  const componentCount = value.services.reduce((sum, service) => sum + service.components.length, 0);
  const targetCount = value.services.reduce(
    (sum, service) => sum + service.components.reduce((total, component) => total + component.clusters.length, 0),
    0,
  );

  return [
    value.clusters.length + " clusters",
    value.products.length + " products",
    value.services.length + " services",
    componentCount + " components",
    targetCount + " targets",
  ].join(", ");
};
const NonInjectedProductNavigationPreference = observer(
  ({ userPreferences, showSuccessNotification }: Dependencies) => {
    const storedJson = formatProductNavigation(userPreferences.productNavigation);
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
          Configure clusters, optional products, services, components, and hidden components used by the Products page.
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
              {validation.value.services.map((service) => (
                <li key={service.id}>
                  {service.name}
                  <ul>
                    {service.components.map((component) => (
                      <li key={component.id}>
                        {component.name} ({component.namespace}, {component.clusters.length} clusters)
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
