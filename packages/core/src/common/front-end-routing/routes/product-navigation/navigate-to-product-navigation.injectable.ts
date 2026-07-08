/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getInjectable } from "@ogre-tools/injectable";
import { navigateToRouteInjectionToken } from "../../navigate-to-route-injection-token";
import productNavigationRouteInjectable from "./product-navigation-route.injectable";

export type NavigateToProductNavigation = () => void;

const navigateToProductNavigationInjectable = getInjectable({
  id: "navigate-to-product-navigation",

  instantiate: (di): NavigateToProductNavigation => {
    const navigateToRoute = di.inject(navigateToRouteInjectionToken);
    const route = di.inject(productNavigationRouteInjectable);

    return () => navigateToRoute(route);
  },
});

export default navigateToProductNavigationInjectable;
