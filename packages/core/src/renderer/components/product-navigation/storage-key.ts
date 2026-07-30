/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

const selectedProductNavigationNamespaceStorageKeyPrefix = "product-navigation:selected-namespace";

export const getSelectedProductNavigationNamespaceStorageKey = (clusterId: string) =>
  `${selectedProductNavigationNamespaceStorageKeyPrefix}:${clusterId}`;
