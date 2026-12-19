import { cookies } from "next/headers";

import { guestSessionCookie } from "@/lib/billing/guest-attempt";
import {
  GUEST_CHECKOUT_COOKIE,
  getGuestCheckoutSummary,
} from "@/lib/billing/guest-checkout";
import { getBillingPackage } from "@/lib/billing/packages";

type AuthQuery = {
  checkout_session?: string | string[];
  package?: string | string[];
  next?: string | string[];
};

export type AuthPageProps = { searchParams: Promise<AuthQuery> };

export async function getAuthFormContext(query: AuthQuery) {
  const sessionId = query.checkout_session;
  if (
    typeof sessionId === "string" &&
    sessionId.length <= 255 &&
    /^cs_[A-Za-z0-9_]+$/.test(sessionId)
  ) {
    const store = await cookies();
    const token =
      store.get(guestSessionCookie(sessionId))?.value ??
      store.get(GUEST_CHECKOUT_COOKIE)?.value;
    const checkout = await getGuestCheckoutSummary(sessionId, token).catch(
      () => null,
    );
    if (checkout?.state === "paid") {
      return { checkoutSessionId: sessionId, email: checkout.email };
    }
    // A buyer on a new device can still claim with a verified email.
    return { nextPath: "/billing/recover" };
  }

  const next = query.next;
  const nextPath =
    typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.includes("\\") &&
    !next.includes("://")
      ? next
      : undefined;
  const packageId =
    typeof query.package === "string"
      ? getBillingPackage(query.package)?.id
      : undefined;

  return { nextPath, packageId };
}
