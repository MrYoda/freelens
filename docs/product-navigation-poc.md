# Product-centric Kubernetes navigation PoC

## Status and scope

The PoC is implemented. It adds a product-first entry point to Freelens while preserving the existing cluster-first navigation and Kubernetes resource pages.

Clusters, products, and services are independent top-level collections. A service may optionally reference a product, while each component belongs to a service, owns exactly one namespace, and can reference several clusters. Selecting a cluster activates it, selects the component namespace, and opens the Pods page.

The current hierarchy source is a JSON value stored in user preferences. Git repositories and generated hierarchy sources are intentionally deferred to later iterations.

## User experience

### Entry point

A **Products** button in the application top bar opens the global `/products` route. The route is not hosted inside a cluster frame, so users do not need to open an arbitrary cluster first.

The Products page renders a table with **Service**, **Component**, **Namespace and clusters**, and **Hidden** columns. A service cell spans all of its visible components. Products are not displayed, but their IDs and names participate in filtering.

The filter matches relevant cluster, product, service, and component fields by case-insensitive substring. Hidden components are omitted by default. **Show hidden** reveals dimmed, struck-through rows, and each component checkbox updates the separate `hidden` preference immediately.

Selecting a target always performs the following user-visible action:

1. Resolve the configured target to a Kubernetes cluster catalog entity.
2. Activate or reveal that cluster.
3. Select only the component namespace in the cluster namespace filter.
4. Navigate the cluster frame to `/pods`.

This behavior is the same for a newly opened cluster and an already loaded, hidden cluster frame.

### Preferences editor

`Preferences -> Application` contains the Product navigation editor. It provides:

- a JSON text editor;
- `Apply`, `Reset`, and `Copy JSON` actions;
- inline structural and duplicate-ID validation;
- a summary of product, service, component, and target counts;
- a hierarchy preview.

`Apply` only updates preferences after successful parsing and validation. `Reset` discards unsaved editor changes and reloads the persisted value.

## Data model

The hierarchy is stored under `productNavigation` in user preferences:

```json
{
  "clusters": [{ "id": "cluster-a", "name": "Cluster A" }],
  "products": [{ "id": "product-a", "name": "Product A" }],
  "services": [
    {
      "id": "service-a",
      "name": "Service A",
      "productId": "product-a",
      "components": [
        {
          "id": "component-a",
          "name": "Component A",
          "namespace": "namespace-a",
          "clusters": ["cluster-a"]
        }
      ]
    }
  ],
  "hidden": {
    "services": { "service-a": { "components": ["component-a"] } }
  }
}
```

The TypeScript model is:

```ts
interface ProductNavigationPreferences {
  clusters: ProductNavigationCluster[];
  products: ProductNavigationProduct[];
  services: ProductNavigationService[];
  hidden: ProductNavigationHidden;
}

interface ProductNavigationCluster {
  id: string;
  name: string;
}

interface ProductNavigationProduct {
  id: string;
  name: string;
}

interface ProductNavigationService {
  id: string;
  name: string;
  productId?: string;
  components: ProductNavigationComponent[];
}

interface ProductNavigationComponent {
  id: string;
  name: string;
  namespace: string;
  clusters: string[];
}

interface ProductNavigationHidden {
  services: Record<string, { components: string[] }>;
}
```

The optional product reference lets standalone services appear without an artificial product. Hidden state is separate from generated topology so UI preferences can be updated independently.

### Cluster resolution

A component cluster ID is resolved against the Kubernetes catalog in this order:

1. direct catalog lookup by `clusterId`;
2. Kubernetes cluster entity ID equal to `clusterId`;
3. cluster name equal to the configured ID.

After resolution, all navigation messages use the catalog entity ID. The top-level cluster name is the human-friendly button label.

### Normalization and persistence

`normalizeProductNavigationPreferences` supplies missing top-level collections, service component arrays, and `hidden.services`. The preference descriptor uses the same normalization when reading stored data.

Relevant implementation areas:

- model and normalization: `packages/core/src/features/user-preferences/common/preferences-helpers.ts`;
- descriptor: `packages/core/src/features/user-preferences/common/preference-descriptors.injectable.ts`;
- persistence: `packages/core/src/features/user-preferences/common/storage.injectable.ts`;
- editor: `packages/core/src/features/preferences/renderer/preference-items/application/product-navigation/`.

## Front-end architecture

### Global route and top-bar integration

The global route is `/products` with `clusterFrame: false`. Its route, navigation action, and route component are registered through the normal front-end routing injection tokens.

Relevant implementation areas:

- route and navigation action: `packages/core/src/common/front-end-routing/routes/product-navigation/`;
- top-bar item: `packages/core/src/renderer/components/layout/top-bar/top-bar-items/navigation-to-products/`;
- page and navigation behavior: `packages/core/src/renderer/components/product-navigation/`.

The page has its own stacking layer because loaded cluster iframes remain mounted under `#lens-views` even when a global route is active.

## Target activation architecture

Freelens uses a root renderer frame plus cross-origin cluster iframes. Their `localStorage` instances are origin-scoped, and a renderer message sent through the messaging abstraction first arrives in the Electron main process. Product target activation therefore uses an explicit root-renderer -> main -> cluster-renderer protocol.

### Message channels

Three typed channels are declared in `packages/core/src/common/product-navigation/target-channel.ts`:

| Channel | Payload | Purpose |
| --- | --- | --- |
| `product-navigation-target-ready` | catalog cluster ID | Cluster frame announces that its message listeners are active. |
| `product-navigation-target` | catalog cluster ID and namespace | Root requests namespace selection and Pods navigation. |
| `product-navigation-target-applied` | catalog cluster ID | Cluster confirms the request was applied so root can clear pending state. |

### Pending target storage

Before navigation, the root renderer writes the namespace to:

```text
product-navigation:selected-namespace:<resolved catalog cluster ID>
```

This is root-frame `localStorage`, not cluster-frame storage. It provides retry state while a new cluster frame is being created. The entry is deleted only after an `applied` acknowledgement.

### Existing cluster frame flow

For a cluster frame that is already loaded, even if currently hidden:

1. The Products page resolves the cluster and stores the pending namespace.
2. The root renderer immediately sends `product-navigation-target`.
3. The main process looks up the registered Electron frame coordinates for that cluster.
4. Main calls `WebContents.sendToFrame` for that exact cluster iframe.
5. The cluster renderer verifies that the message cluster ID matches its hosted cluster ID.
6. It updates `selectedNamespacesStorage` to `[namespace]` and calls the existing `navigateToPods` action.
7. It sends `product-navigation-target-applied`.
8. Main relays the acknowledgement and root deletes the pending key.
9. Root navigation reveals the target cluster frame, now on `/pods` with the requested namespace.

Immediate delivery is important because an already loaded frame does not announce readiness again.

### New cluster frame flow

For a cluster that has not been opened yet:

1. The root performs the same immediate send, but main has no registered frame coordinates and safely drops that attempt.
2. Normal cluster navigation activates the cluster and creates its iframe.
3. Message-channel listeners start during `onLoadOfApplication`.
4. During the subsequent `afterApplicationIsLoaded` lifecycle slot, the cluster frame sends `product-navigation-target-ready`.
5. The main ready relay records the sender's Electron `processId` and `frameId`, keyed by catalog cluster ID, then relays readiness to the root renderer.
6. Root reads the pending namespace and retries `product-navigation-target`.
7. The remaining apply and acknowledgement steps are identical to the existing-frame flow.

The lifecycle ordering is intentional. Sending readiness during `onLoadOfApplication` causes a race in which the target can arrive before the target listener is enlisted.

### Why exact frame delivery is used

Generic main-to-renderer broadcast reliably reaches the root frame but is not sufficient for cluster subframes. The main process therefore records coordinates from the iframe's ready IPC event and targets the exact frame with `[processId, frameId]`.

Relevant implementation areas:

- frame registry and relays: `packages/core/src/main/product-navigation/`;
- readiness, retry, apply, acknowledgement cleanup, and target navigation: `packages/core/src/renderer/components/product-navigation/`;
- one-shot storage key: `packages/core/src/renderer/components/product-navigation/storage-key.ts`.

## Validation rules

The Preferences editor validates before saving:

- the root value is an object;
- `clusters`, `products`, `services`, component `clusters`, and `components` are arrays;
- every `id`, `name`, and `namespace` required by the model is a non-empty string;
- cluster, product, and service IDs are unique in their top-level collections;
- component IDs are unique within a service;
- cluster IDs are unique within a component and reference configured clusters;
- optional product IDs and hidden component IDs reference existing objects.

The editor validates configuration references, but it does not require configured clusters to be currently registered in the catalog. Unresolved clusters produce an error notification when selected.

## Dependency injection and generated files

This feature uses explicit DI registration for main and renderer processes. Run:

```bash
pnpm build:di
```

when adding, moving, or removing injectable files. Do not hand-maintain generated `register-injectables.ts` files.

Main registrations install the frame registry and three channel relays. Renderer registrations install the route component, navigation action dependencies, readiness runnable, target listeners, and preference UI.

## Temporary diagnostics

Cross-frame diagnostics currently use the prefix:

```text
[PRODUCT-NAV-DEBUG]
```

The helper is isolated in `packages/core/src/common/product-navigation/debug.ts`. Log fields intentionally exclude cluster IDs and names, namespaces, URLs, and product hierarchy data. Once target navigation is considered stable, remove the helper and every `productNavigationDebug` call site in one cleanup commit.

## Tests

Current focused tests cover:

- immediate target send before cluster route navigation;
- pending namespace storage;
- namespace selection and Pods navigation only in the matching cluster frame;
- acknowledgement emission after applying a target.

Cross-origin Electron subframe delivery and lifecycle timing still require an application-level integration test or manual Electron verification; unit tests replace the messaging abstraction and cannot reproduce those boundaries.

## Known limitations and next iterations

- The hierarchy is manually edited JSON rather than generated from source repositories.
- Component namespace is shared by all of its cluster targets; per-target namespaces are not represented.
- The Products page is a simple expanded hierarchy without search, collapse state, health, version, or drift indicators.
- Cluster existence is checked on target selection rather than during preference editing.
- Frame registry cleanup currently relies on later readiness replacing coordinates for the same cluster; explicit cleanup on frame destruction can be added if stale entries become observable.
- Pending entries can remain if cluster activation never completes; a future implementation may add expiration or cancellation.
- Temporary diagnostics must be removed after stabilization.

Planned follow-up work:

1. Add search, collapse state, recent targets, and richer target status to the Products page.
2. Add import/export and schema versioning to the editor.
3. Introduce pluggable Git/script hierarchy sources with caching, provenance, and merge rules.
4. Add Electron integration coverage for new-frame and existing-frame target activation.
5. Decide whether the model should support a namespace per cluster target in a future schema version.
