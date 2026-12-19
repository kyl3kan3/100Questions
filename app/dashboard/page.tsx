import { cookies } from "next/headers";
import { readinessDomain, READINESS_DOMAIN_COOKIE } from "@/lib/readiness-offer";
import { eq } from "drizzle-orm";
import { CreditCard, Gauge, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { BillingActions } from "@/components/billing-actions";
import { CheckoutReturnStatus } from "@/components/checkout-return-status";
import { RunForm } from "@/components/run-form";
import { RunHistory } from "@/components/run-history";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasUnlimitedAccess } from "@/lib/access";
import { getAuthenticatedUser } from "@/lib/auth/session";
import {
  getCreditBalance,
  hasPurchasedCredits,
  isStripeCheckoutConfigured,
} from "@/lib/billing/credits";
import {
  formatPackagePrice,
  getPublicBillingPackages,
} from "@/lib/billing/packages";
import { getBenchmarkConfig, PROVIDERS } from "@/lib/config";
import { getDb } from "@/lib/db";
import { billingCustomers } from "@/lib/db/schema";
import { getRunLibrary } from "@/lib/run-library";

export const metadata: Metadata = {
  title: "Dashboard",
  alternates: { canonical: null },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

type DashboardPageProps = {
  searchParams: Promise<{
    checkout?: string | string[];
    session_id?: string | string[];
    buy?: string | string[];
    q?: string;
    page?: string;
    purchase?: string;
  }>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/auth/sign-in?next=/dashboard");
  }

  const unlimitedAccess = hasUnlimitedAccess(user.id);

  const query = await searchParams;
  const search = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
  const historyUrl = (page: number) =>
    `/dashboard?q=${encodeURIComponent(search)}&page=${page}#history`;
  const [creditBalance, hasPurchased, library, customer] = await Promise.all([
    getCreditBalance(user.id),
    hasPurchasedCredits(user.id),
    getRunLibrary(user.id, search, Number(query.page || 1)),
    getDb()
      .select({ id: billingCustomers.id })
      .from(billingCustomers)
      .where(eq(billingCustomers.userId, user.id))
      .limit(1),
  ]);
  const config = getBenchmarkConfig();
  const runs = library.items;
  const completed = library.completed;
  const buyRaw = typeof query.buy === "string" ? query.buy : "";
  const preferredPackageId =
    buyRaw && getPublicBillingPackages(hasPurchased).some((pkg) => pkg.id === buyRaw)
      ? (buyRaw as "intro" | "single" | "three" | "ten")
      : null;

  return (
    <main className="min-h-screen bg-background text-ink">
      <AppHeader email={user.email} userId={user.id} />
      <div className="page-shell py-10 md:py-14">
        {query.purchase === "recovered" && (
          <p role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            Your purchase is linked to this account. Your balance below excludes refunded or expired credits.
          </p>
        )}
        <CheckoutReturnStatus
          state={typeof query.checkout === "string" ? query.checkout : null}
          checkoutSessionId={
            typeof query.session_id === "string" &&
            query.session_id.startsWith("cs_")
              ? query.session_id
              : null
          }
        />
        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1 className="mt-3 text-balance text-3xl font-semibold tracking-[-0.04em] text-ink sm:text-4xl">
              AI visibility, with the evidence attached.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
              Start a new audit, reuse a saved client brief, or compare a previous benchmark. Answers without sources are excluded from scores.
            </p>
          </div>
          {unlimitedAccess ? <Badge variant="success">Unlimited test access</Badge> : null}
        </div>

        {!unlimitedAccess ? (
          <section className="mb-8" aria-labelledby="buy-credits-heading">
            <div className="mb-4">
              <p className="eyebrow">Prepaid benchmark credits</p>
              <h2 id="buy-credits-heading" className="mt-2 text-xl font-semibold text-ink">
                Buy only the benchmarks you need.
              </h2>
            </div>
            <BillingActions
              billingConfigured={isStripeCheckoutConfigured()}
              hasCustomer={customer.length > 0}
              preferredPackageId={preferredPackageId}
              packages={getPublicBillingPackages(hasPurchased).map((billingPackage) => ({
                id: billingPackage.id,
                name: billingPackage.name,
                credits: billingPackage.credits,
                price: formatPackagePrice(billingPackage.priceCents),
                description: billingPackage.description,
              }))}
            />
          </section>
        ) : null}

        <div className="mb-6 grid gap-3 sm:grid-cols-3">
          <Summary
            icon={<CreditCard />}
            label="Available credits"
            value={unlimitedAccess ? "Unlimited" : String(creditBalance)}
            detail={
              unlimitedAccess
                ? "Internal testing access"
                : "One credit reserves one run"
            }
          />
          <Summary icon={<Gauge />} label="Completed runs" value={String(completed)} detail={`${library.total} total benchmarks`} />
          <Summary icon={<ShieldCheck />} label="Coverage threshold" value="90%" detail="Below this, metrics are provisional" />
        </div>

        {!unlimitedAccess && !isStripeCheckoutConfigured() ? (
          <Card className="mb-6 border border-amber-200 bg-amber-50">
            <CardContent className="flex flex-col gap-3 py-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
              <span>Checkout is temporarily unavailable. Your existing credits and reports remain available.</span>
              <Badge variant="warning">Checkout unavailable</Badge>
            </CardContent>
          </Card>
        ) : null}

        <div className="space-y-6">
          <RunForm
            initialDomain={readinessDomain((await cookies()).get(READINESS_DOMAIN_COOKIE)?.value)}
            creditBalance={creditBalance}
            unlimitedAccess={unlimitedAccess}
            providerCount={PROVIDERS.length}
            questionCount={config.benchmark.defaultQuestionCount}
            retentionDays={config.benchmark.retentionDays}
          />
          <section id="history" aria-label="Benchmark library" className="scroll-mt-8 space-y-4 pt-3">
            <form action="/dashboard#history" role="search" className="flex flex-wrap items-end gap-3">
              <div className="min-w-0 basis-full space-y-2 sm:flex-1">
                <Label htmlFor="run-search">Search brands or websites</Label>
                <Input key={search} id="run-search" name="q" type="search" defaultValue={search} maxLength={120} placeholder="Find a client or benchmark" />
              </div>
              <Button type="submit" variant="outline">Search history</Button>
              {search && <Button asChild variant="ghost"><Link href="/dashboard#history">Clear search</Link></Button>}
            </form>
            <RunHistory runs={runs} filtered={Boolean(search)} retentionDays={config.benchmark.retentionDays} />
            {(library.pages > 1 || search) && (
              <nav aria-label="Run history pages" className="flex items-center justify-between gap-3 text-sm">
                {library.page > 1 ? <Link className="text-accent underline underline-offset-4" href={historyUrl(library.page - 1)}>Previous</Link> : <span />}
                <span className="text-center text-muted">Page {library.page} of {library.pages} · {library.matching} matching {library.matching === 1 ? "benchmark" : "benchmarks"}</span>
                {library.page < library.pages ? <Link className="text-accent underline underline-offset-4" href={historyUrl(library.page + 1)}>Next</Link> : <span />}
              </nav>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function Summary({ icon, label, value, detail }: { icon: React.ReactNode; label: string; value: string; detail: string }) {
  return (
    <Card>
      <CardContent className="flex items-start gap-4 p-5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-accent [&>svg]:size-4">{icon}</div>
        <div>
          <p className="text-xs text-muted">{label}</p>
          <p className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-ink tabular-nums">{value}</p>
          <p className="mt-1 text-[11px] leading-4 text-muted">{detail}</p>
        </div>
      </CardContent>
    </Card>
  );
}
