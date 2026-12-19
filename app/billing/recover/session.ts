import "server-only";

import { cookies } from "next/headers";

import { isNeonAuthCookieName } from "@/lib/auth/cookies";
import { isTransientAuthFailure } from "@/lib/auth/errors";
import { auth } from "@/lib/auth/server";

// Verification can complete in another tab before the session cookie refreshes.
// Check the current email and verification status before matching receipts.
export async function getRecoveryUser() {
  const store = await cookies();
  if (!store.getAll().some(({ name }) => isNeonAuthCookieName(name))) {
    return null;
  }

  const { data, error } = await auth.getSession({
    query: { disableCookieCache: "true" },
  });
  if (error && isTransientAuthFailure(error)) {
    throw new Error("Authentication service temporarily unavailable.");
  }
  return error ? null : (data?.user ?? null);
}
