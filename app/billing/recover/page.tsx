import Link from "next/link";
import { redirect } from "next/navigation";

import { AuthShell } from "@/app/auth/auth-shell";
import { AppHeader } from "@/components/app-header";
import { PurchaseRecovery } from "@/components/purchase-recovery";
import { RecoveryForm } from "@/components/recovery-form";
import { PrivateLink } from "@/components/private-link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { listUnclaimedPurchases } from "@/lib/billing/guest-checkout";

import { getRecoveryUser } from "./session";

export const metadata = {
  title: "Recover a purchase",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

function RecoveryUnavailable() {
  return (
    <AuthShell>
      <Card className="w-full max-w-md shadow-xl shadow-ink/10">
        <CardHeader>
          <CardTitle as="h1" className="text-2xl">
            Purchase recovery is unavailable
          </CardTitle>
          <CardDescription>
            We couldn’t check for purchases right now. Please try again in a
            moment.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild className="w-full">
            <PrivateLink href="/billing/recover">Try again</PrivateLink>
          </Button>
        </CardContent>
      </Card>
    </AuthShell>
  );
}

export default async function RecoverPurchasePage() {
  const user = await getRecoveryUser().catch(() => undefined);
  if (user === undefined) return <RecoveryUnavailable />;
  if (!user) redirect("/auth/sign-in?next=/billing/recover");

  const receipts = user.emailVerified
    ? await listUnclaimedPurchases(user.email).catch(() => null)
    : [];
  if (!receipts) return <RecoveryUnavailable />;

  return (
    <>
      <AppHeader email={user.email} userId={user.id} />
      <main className="mx-auto w-full max-w-xl px-4 py-12 sm:py-20">
        <Card>
          <CardHeader>
            <CardTitle as="h1" className="text-2xl sm:text-3xl">
              Recover your purchase
            </CardTitle>
            <CardDescription>
              {user.emailVerified
                ? "We’ve checked for purchases made with "
                : "Verify your payment email to look up your purchases for "}
              <strong className="font-medium text-ink [overflow-wrap:anywhere]">
                {user.email}
              </strong>
              .
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {!user.emailVerified ? (
              <RecoveryForm verify />
            ) : receipts.length ? (
              receipts.map((receipt) => (
                <section
                  key={receipt.sessionId}
                  className="space-y-4 rounded-2xl bg-tint p-4"
                >
                  <h2 className="font-semibold">
                    Purchase recorded{" "}
                    <time dateTime={receipt.createdAt.toISOString()}>
                      {receipt.createdAt.toLocaleDateString("en-US", {
                        dateStyle: "medium",
                      })}
                    </time>
                  </h2>
                  <PurchaseRecovery sessionId={receipt.sessionId} />
                </section>
              ))
            ) : (
              <div className="space-y-4">
                <p className="text-sm leading-6 text-muted">
                  No unclaimed purchases were found. If you just paid, check
                  again shortly or{" "}
                  <Link
                    className="text-accent underline underline-offset-4"
                    href="/support"
                  >
                    contact support
                  </Link>{" "}
                  with your receipt.
                </p>
                <Button asChild variant="secondary" className="w-full">
                  <PrivateLink href="/billing/recover">Check again</PrivateLink>
                </Button>
              </div>
            )}
            <form
              action="/auth/sign-out?recover=1"
              method="post"
              className="border-t border-line pt-4 text-center"
            >
              <Button type="submit" variant="link" size="sm">
                Sign out and switch accounts
              </Button>
            </form>
          </CardContent>
        </Card>
        <p className="mt-6 text-center text-sm">
          <Link
            className="text-accent underline-offset-4 hover:underline"
            href="/dashboard"
          >
            Back to dashboard
          </Link>
        </p>
      </main>
    </>
  );
}
