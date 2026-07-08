/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getInjectable } from "@ogre-tools/injectable";
import selectedNamespacesStorageInjectable from "../../../features/namespace-filtering/renderer/storage.injectable";
import { beforeClusterFrameStartsSecondInjectionToken } from "../../before-frame-starts/tokens";
import hostedClusterIdInjectable from "../../cluster-frame-context/hosted-cluster-id.injectable";
import { getSelectedProductNavigationNamespaceStorageKey } from "./storage-key";

const applyPendingProductNavigationNamespaceInjectable = getInjectable({
  id: "apply-pending-product-navigation-namespace",
  instantiate: (di) => ({
    run: () => {
      const hostedClusterId = di.inject(hostedClusterIdInjectable);
      const selectedNamespacesStorage = di.inject(selectedNamespacesStorageInjectable);

      if (!hostedClusterId) {
        return;
      }

      const storageKey = getSelectedProductNavigationNamespaceStorageKey(hostedClusterId);
      const namespace = window.localStorage.getItem(storageKey);

      if (!namespace) {
        return;
      }

      selectedNamespacesStorage.set([namespace]);
      window.localStorage.removeItem(storageKey);
    },
  }),
  injectionToken: beforeClusterFrameStartsSecondInjectionToken,
});

export default applyPendingProductNavigationNamespaceInjectable;
