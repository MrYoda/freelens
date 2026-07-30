/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { getInjectable } from "@ogre-tools/injectable";
import productNavigationRouteInjectable from "../../../common/front-end-routing/routes/product-navigation/product-navigation-route.injectable";
import { routeSpecificComponentInjectionToken } from "../../routes/route-specific-component-injection-token";
import { ProductNavigationPage } from "./product-navigation-page";

const productNavigationRouteComponentInjectable = getInjectable({
  id: "product-navigation-route-component",

  instantiate: (di) => ({
    route: di.inject(productNavigationRouteInjectable),
    Component: ProductNavigationPage,
  }),

  injectionToken: routeSpecificComponentInjectionToken,
});

export default productNavigationRouteComponentInjectable;
