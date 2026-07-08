/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { Icon } from "@freelensapp/icon";
import { withInjectables } from "@ogre-tools/injectable-react";
import { observer } from "mobx-react";
import React from "react";
import navigateToProductNavigationInjectable from "../../../../../../common/front-end-routing/routes/product-navigation/navigate-to-product-navigation.injectable";
import productNavigationRouteInjectable from "../../../../../../common/front-end-routing/routes/product-navigation/product-navigation-route.injectable";
import routeIsActiveInjectable from "../../../../../routes/route-is-active.injectable";

import type { IComputedValue } from "mobx";

interface Dependencies {
  disabled: IComputedValue<boolean>;
  navigateToProducts: () => void;
}

const NonInjectedNavigationToProducts = observer(({ disabled, navigateToProducts }: Dependencies) => (
  <Icon
    data-testid="products-button"
    material="account_tree"
    onClick={navigateToProducts}
    disabled={disabled.get()}
    tooltip="Products"
  />
));

export const NavigationToProducts = withInjectables<Dependencies>(NonInjectedNavigationToProducts, {
  getProps: (di) => ({
    disabled: di.inject(routeIsActiveInjectable, di.inject(productNavigationRouteInjectable)),
    navigateToProducts: di.inject(navigateToProductNavigationInjectable),
  }),
});
