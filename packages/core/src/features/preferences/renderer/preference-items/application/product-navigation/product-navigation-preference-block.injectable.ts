/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getInjectable } from "@ogre-tools/injectable";
import { preferenceItemInjectionToken } from "../../preference-item-injection-token";
import { ProductNavigationPreference } from "./product-navigation-preference";

const productNavigationPreferenceBlockInjectable = getInjectable({
  id: "product-navigation-preference-item",

  instantiate: () => ({
    kind: "block" as const,
    id: "product-navigation",
    parentId: "application-page",
    orderNumber: 45,
    Component: ProductNavigationPreference,
  }),

  injectionToken: preferenceItemInjectionToken,
});

export default productNavigationPreferenceBlockInjectable;
