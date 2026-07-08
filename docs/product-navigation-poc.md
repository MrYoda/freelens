# Product-centric Kubernetes navigation PoC

## Problem statement

Freelens is organized around a Kubernetes cluster and then around resources scoped by namespace. That model is still the right default for platform and incident workflows, but product teams often start from a different mental model:

```text
product -> service -> component -> cluster + namespace
```

A product contains services, a service contains components, and a component can be deployed to several clusters at once. A single service component must map to exactly one namespace per product/service/component definition, while that same namespace may exist in multiple clusters.

The PoC should add this product-centric navigation without replacing the existing cluster sidebar, namespace filtering, catalog, resource pages, or favorites.

## UX research summary

### Current Freelens navigation primitives

Freelens already has several useful primitives for this feature:

- **Top-level routes**: app-level navigation can expose product navigation before a user chooses a cluster, while cluster routes remain the execution surface for Kubernetes resources.
- **Namespace filter**: namespaced resource pages already react to selected namespaces. Selecting a component target can reuse the namespace filter instead of inventing another scoping mechanism.
- **Hierarchical pages**: a dedicated Products page can render product/service/component trees without forcing the user to enter an arbitrary cluster first.
- **Routing**: cluster routes can be opened through the existing frontend route system, so cross-cluster component targets can navigate to the target cluster and then apply a namespace selection.
- **User preferences storage**: app preferences already persist JSON-compatible user settings, which is enough for a PoC hierarchy source.

### User goals

1. Find a product quickly without remembering which cluster hosts it.
2. Drill down through service and component names with minimal context switching.
3. See all runtime locations of a component before choosing one.
4. Jump to the target cluster and namespace while keeping the current resource navigation intact.
5. Keep the existing cluster/resource sidebar available for Kubernetes-native tasks.

### Proposed UI pattern

Add a **Products** entry to the top-level application navigation next to the existing global navigation controls. It opens a dedicated Products page before any cluster is selected. The page uses four levels:

```text
Products
  Product name
    Service name
      Component name
        cluster-name / namespace
```

Interaction rules:

- Product, service, and component nodes are grouped hierarchically.
- A component node shows a compact summary such as `3 targets`.
- A target leaf is actionable:
  - If the target is in the active cluster, select the target namespace and keep the current Kubernetes page.
  - If the target is in another cluster, navigate to that cluster view and select the target namespace after the target frame is active.
- After a target is selected, Freelens opens the target cluster view and applies the component namespace, so the existing cluster sidebar and resource pages remain the execution surface.
- Later iterations can add badges for health, deployment version, and drift once the hierarchy is generated from Git repositories and scripts.

## PoC data model

Store the hierarchy in user preferences as JSON under `productNavigation`:

```json
{
  "products": [
    {
      "id": "checkout",
      "name": "Checkout",
      "services": [
        {
          "id": "payments",
          "name": "Payments",
          "components": [
            {
              "id": "api",
              "name": "API",
              "namespace": "checkout-payments-api",
              "targets": [
                { "clusterId": "prod-eu", "clusterName": "prod-eu" },
                { "clusterId": "prod-us", "clusterName": "prod-us" }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

Recommended TypeScript shape:

```ts
export interface ProductNavigationPreferences {
  products: ProductNavigationProduct[];
}

export interface ProductNavigationProduct {
  id: string;
  name: string;
  services: ProductNavigationService[];
}

export interface ProductNavigationService {
  id: string;
  name: string;
  components: ProductNavigationComponent[];
}

export interface ProductNavigationComponent {
  id: string;
  name: string;
  namespace: string;
  targets: ProductNavigationTarget[];
}

export interface ProductNavigationTarget {
  clusterId: string;
  clusterName?: string;
}
```

The namespace intentionally lives on the component because the product requirement says one component of one service belongs to one namespace, while the target list identifies the clusters where that namespace is present.

## Implementation plan

### Iteration 1: top-level Products navigation PoC

1. Add `productNavigation` to user preference descriptors with a default empty product list.
2. Add a top-level Products route and navigation action.
3. Add a Products page with product/service/component/target children.
4. Add target click behavior:
   - resolve a Kubernetes cluster from `clusterId` or `clusterName`,
   - inject `navigateToClusterView`,
   - store a one-shot pending namespace selection,
   - navigate to the resolved cluster entity id so cluster activation happens normally,
   - select the component namespace when the target cluster frame starts.
5. Keep the data source read-only in the UI for PoC; users can edit the JSON settings file directly or through a later settings panel.

### Iteration 2: settings editor

Add a Preferences page section with:

- JSON editor with schema validation,
- preview tree,
- import/export actions,
- validation errors for duplicate product/service/component ids, empty namespaces, and targets that reference missing clusters.

### Iteration 3: generated hierarchy

Replace manual JSON with pluggable sources:

- Git repository source definitions,
- script execution and caching,
- schema versioning,
- provenance metadata per product/service/component,
- merge strategy for several source repositories.

## Validation rules

The PoC should validate the following before rendering targets:

- Product ids are unique.
- Service ids are unique within a product.
- Component ids are unique within a service.
- Component namespace is non-empty.
- Target `clusterId` is non-empty.
- Duplicate targets for the same component and cluster are ignored or reported.

## Why this complements the current UI

This design keeps Kubernetes-native pages and namespace filtering as the execution surface. Product navigation only answers the question "where is this product component running?" and then hands the user back to the existing cluster/namespace/resource workflow. That avoids duplicating resource views, preserves extension compatibility, and lets teams adopt product navigation incrementally.

## Iteration 1 implementation notes

The first implementation adds a JSON-backed `productNavigation` user preference, a top-level Products route, and a Products button in the application top bar.
Target leaf clicks resolve the configured target to a Kubernetes catalog entity, store a one-shot pending namespace selection in `localStorage`, navigate to that cluster, and apply the namespace selection when the target cluster frame starts.

## Iteration 2 implementation notes

The second implementation adds a Preferences → Application editor for the `productNavigation` JSON.
The editor validates the hierarchy before saving, reports duplicate ids and missing required fields, shows a compact preview, supports resetting unsaved changes, and copies the persisted JSON for export.
