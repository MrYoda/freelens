/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getInjectable } from "@ogre-tools/injectable";
import { computed } from "mobx";
import { topBarItemOnLeftSideInjectionToken } from "../top-bar-item-injection-token";
import { NavigationToProducts } from "./navigation-to-products";

const navigationToProductsTopBarItemInjectable = getInjectable({
  id: "navigation-to-products-top-bar-item",

  instantiate: () => ({
    id: "navigation-to-products",
    isShown: computed(() => true),
    orderNumber: 25,
    Component: NavigationToProducts,
  }),

  injectionToken: topBarItemOnLeftSideInjectionToken,
});

export default navigationToProductsTopBarItemInjectable;
