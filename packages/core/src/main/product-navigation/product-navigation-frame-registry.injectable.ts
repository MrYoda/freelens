/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getInjectable } from "@ogre-tools/injectable";

export interface ProductNavigationFrameCoordinates {
  frameId: number;
  processId: number;
}

const productNavigationFrameRegistryInjectable = getInjectable({
  id: "product-navigation-frame-registry",
  instantiate: () => new Map<string, ProductNavigationFrameCoordinates>(),
});

export default productNavigationFrameRegistryInjectable;
