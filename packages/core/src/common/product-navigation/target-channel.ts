/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

import type { MessageChannel } from "@freelensapp/messaging";

export interface ProductNavigationTargetMessage {
  clusterId: string;
  namespace: string;
}

export const productNavigationTargetChannel: MessageChannel<ProductNavigationTargetMessage> = {
  id: "product-navigation-target",
};

export const productNavigationTargetReadyChannel: MessageChannel<string> = {
  id: "product-navigation-target-ready",
};

export const productNavigationTargetAppliedChannel: MessageChannel<string> = {
  id: "product-navigation-target-applied",
};
