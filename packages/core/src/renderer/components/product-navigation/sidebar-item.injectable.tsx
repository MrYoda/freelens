/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import { sidebarItemInjectionToken } from "@freelensapp/cluster-sidebar";
import { Icon } from "@freelensapp/icon";
import { getInjectable } from "@ogre-tools/injectable";
import { noop } from "lodash/fp";
import { computed } from "mobx";
import React from "react";
import { SidebarMenuItem, sidebarMenuItemIds } from "../../../common/sidebar-menu-items-starting-order";
import { getClusterPageMenuOrderInjectable } from "../../../features/user-preferences/common/cluster-page-menu-order.injectable";
import userPreferencesStateInjectable from "../../../features/user-preferences/common/state.injectable";

let id = SidebarMenuItem.Products;

const productNavigationSidebarItemInjectable = getInjectable({
  id,

  instantiate: (di) => {
    const getClusterPageMenuOrder = di.inject(getClusterPageMenuOrderInjectable);
    const userPreferences = di.inject(userPreferencesStateInjectable);

    return {
      parentId: null,
      title: "Products",
      getIcon: () => <Icon material="account_tree" />,
      onClick: noop,
      isVisible: computed(() => (userPreferences.productNavigation?.products ?? []).length > 0),
      orderNumber: getClusterPageMenuOrder(id, sidebarMenuItemIds[id]),
    };
  },

  injectionToken: sidebarItemInjectionToken,
});

export default productNavigationSidebarItemInjectable;
