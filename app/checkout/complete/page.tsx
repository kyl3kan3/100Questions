import { cookies } from "next/headers";
import Link from "next/link";
import type { ReactNode } from "react";

import { AuthShell } from "@/app/auth/auth-shell";
import { getRecoveryUser } from "@/app/billing/recover/session";
import { AnalyticsEvent } from "@/components/analytics-event";
import { AuthForm } from "@/components/auth-form";
import { PurchaseRecovery } from "@/components/purchase-recovery";
import { RecoveryForm } from "@/components/recovery-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { guestSessionCookie } from "@/lib/billing/guest-attempt";
import {
  GUEST_CHECKOUT_COOKIE,
  getGuestCheckoutSummary,
  normalizePurchaseEmail,
} from "@/lib/billing/guest-checkout";

export const metadata = {
  title: "Complete your purchase",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

function StatusCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Card className="w-full max-w-md shadow-xl shadow-ink/10">
      <CardHeader>
        <CardTitle as="h1" className="text-2xl">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 pt-4 text-sm leading-6 text-muted">
        {children}
      </CardContent>
    </Card>
  );
}

export default async function CheckoutCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  const query = await searchParams;
  const sessionId =
    typeof query.session_id === "string" ? query.session_id : "";
  const cookieStore = await cookies();
  const token =
    cookieStore.get(guestSessionCookie(sessionId))?.value ??
    cookieStore.get(GUEST_CHECKOUT_COOKIE)?.value;
  const user = sessionId
    ? await getRecoveryUser().catch(() => undefined)
    : null;
  const checkout =
    user === undefined
      ? { state: "invalid" as const }
      : await getGuestCheckoutSummary(
          sessionId,
          token,
          user?.emailVerified ? user.email : undefined,
        ).catch(() => ({ state: "invalid" as const }));

  return (
    <AuthShell>
      {checkout.state === "paid" ? (
        <>
          <AnalyticsEvent
            event="purchase_completed"
            onceKey={`purchase:${sessionId}`}
            properties={{ checkout_flow: "guest" }}
          />
          {user ? (
            <StatusCard title="Claim your purchase">
              {normalizePurchaseEmail(user.email) !== checkout.email ? (
                <>
                  <p>
                    Sign in with the email used for payment to claim this
                    purchase.
                  </p>
                  <form
                    action={`/auth/sign-out?checkout_session=${encodeURIComponent(sessionId)}`}
                    method="post"
                  >
                    <Button type="submit" className="w-full">
                      Sign out and switch accounts
                    </Button>
                  </form>
                </>
              ) : !user.emailVerified ? (
                <>
                  <p>
                    Verify{" "}
                    <strong className="text-ink [overflow-wrap:anywhere]">
                      {user.email}
                    </strong>{" "}
                    to add your purchase to this account.
                  </p>
                  <RecoveryForm verify />
                </>
              ) : (
                <>
                  <p>
                    Your payment is confirmed. Add your benchmark credit to{" "}
                    <strong className="text-ink [overflow-wrap:anywhere]">
                      {user.email}
                    </strong>
                    .
                  </p>
                  <PurchaseRecovery sessionId={sessionId} />
                </>
              )}
            </StatusCard>
          ) : (
            <AuthForm
              mode="sign-up"
              checkoutSessionId={sessionId}
              email={checkout.email}
            />
          )}
        </>
      ) : checkout.state === "processing" ? (
        <StatusCard title="Your payment is processing">
          <p>
            Stripe is still confirming your payment. Check again in a moment to
            continue setting up your account.
          </p>
          <form method="get" action="/checkout/complete">
            <input type="hidden" name="session_id" value={sessionId} />
            <Button type="submit" className="w-full">
              Check payment status
            </Button>
          </form>
        </StatusCard>
      ) : (
        <StatusCard title="We couldn’t verify this checkout">
          <p>
            Sign in with the email used for payment to recover your purchase on
            any device. You can also{" "}
            <Link
              className="text-accent underline underline-offset-4"
              href="/support"
            >
              contact support
            </Link>{" "}
            with your receipt.
          </p>
          <Button asChild className="w-full">
            <Link href="/billing/recover">Recover purchase</Link>
          </Button>
        </StatusCard>
      )}
    </AuthShell>
  );
}
