// Browser-side Neon Auth client. `createAuthClient()` points at the same-origin
// /api/auth/* mount provisioned in app/api/auth/[...path]/route.ts.
"use client";

import { createAuthClient } from "@neon/auth/next";

export const authClient = createAuthClient();

// Access-token cache. authClient.token() makes an HTTP call to the Neon-Auth
// proxy, so every API hit would pay a round trip without this. Neon JWTs
// expire in 15 min; we refresh with a 60s safety margin.
let cached: { token: string; expiresAt: number } | null = null;

/**
 * Returns a short-lived Ed25519 JWT the Go backend can verify. The call
 * caches for ~14 min and is safe to await on every /api/* request.
 * Returns null when there is no active session.
 */
export async function getNeonAccessToken(): Promise<string | null> {
  const now = Date.now();
  if (cached && cached.expiresAt > now + 60_000) return cached.token;
  try {
    const r = (await authClient.token()) as { data?: { token?: string }; error?: unknown };
    const tok = r?.data?.token;
    if (!tok) return null;
    // JWTs are self-describing — parse exp out of the payload to size the cache.
    try {
      const parts = tok.split(".");
      const payload = JSON.parse(atob(parts[1].replace(/-/g, "+").replace(/_/g, "/")));
      const exp = typeof payload.exp === "number" ? payload.exp * 1000 : now + 14 * 60_000;
      cached = { token: tok, expiresAt: exp };
    } catch {
      cached = { token: tok, expiresAt: now + 14 * 60_000 };
    }
    return tok;
  } catch {
    return null;
  }
}

/** Clears the token cache. Call on sign-out. */
export function clearNeonAccessTokenCache(): void {
  cached = null;
}
