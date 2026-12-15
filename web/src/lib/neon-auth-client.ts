// Browser-side Neon Auth client. `createAuthClient()` points at the same-origin
// /api/auth/* mount provisioned in app/api/auth/[...path]/route.ts.
"use client";

import { createAuthClient } from "@neon/auth/next";

export const authClient = createAuthClient();
