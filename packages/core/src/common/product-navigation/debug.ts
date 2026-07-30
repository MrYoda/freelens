/**
 * Copyright (c) Freelens Authors. All rights reserved.
 * Licensed under MIT License. See LICENSE in root directory for more information.
 */

// Temporary diagnostics for the product-navigation PoC. Keep every field free
// of cluster names, cluster IDs, namespaces, URLs, and other user data so the
// resulting logs can be shared without redaction. Remove this helper and its
// call sites after the cross-frame navigation issue is resolved.
export const productNavigationDebug = (
  scope: "root-renderer" | "cluster-renderer" | "main",
  event: string,
  details: Record<string, boolean | number | string | undefined> = {},
) => {
  console.info("[PRODUCT-NAV-DEBUG]", scope, event, details);
};
