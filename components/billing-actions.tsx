"use client";

import { Check, CreditCard, LoaderCircle, ReceiptText, Tag } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { BillingPackageId } from "@/lib/billing/packages";
import { trackEvent } from "@/lib/analytics";

export type PurchasePackage = {
  id: BillingPackageId;
  name: string;
  credits: number;
  price: string;
  description: string;
};

type BillingActionsProps = {
  billingConfigured: boolean;
  hasCustomer: boolean;
  packages: PurchasePackage[];
  preferredPackageId?: BillingPackageId | null;
};

type PendingAction = BillingPackageId | "portal" | "promo" | null;

async function readError(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    return body.error || "The billing request failed.";
  } catch {
    return "The billing request failed.";
  }
}

async function createCheckout(
  packageId: BillingPackageId,
  requestKey: string,
  signal?: AbortSignal,
): Promise<string> {
  trackEvent("checkout_started", { package_id: packageId });
  const response = await fetch("/api/billing/checkout", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": requestKey,
    },
    body: JSON.stringify({ packageId, requiresAuth: true }),
    signal,
  });
  if (!response.ok) throw new Error(await readError(response));
  const body = (await response.json()) as { url?: string };
  if (!body.url) throw new Error("Stripe Checkout was unavailable.");
  return body.url;
}

export function BillingActions({
  billingConfigured,
  hasCustomer,
  packages,
  preferredPackageId = null,
}: BillingActionsProps) {
  const router = useRouter();
  const autoPackage = billingConfigured && packages.some((pkg) => pkg.id === preferredPackageId)
    ? preferredPackageId
    : null;
  const [pending, setPending] = useState<PendingAction>(autoPackage);
  const [error, setError] = useState<string | null>(null);
  const [promoCode, setPromoCode] = useState("");
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const requestKeys = useRef<Partial<Record<BillingPackageId, string>>>({});
  function requestKey(packageId: BillingPackageId) {
    return (requestKeys.current[packageId] ??= crypto.randomUUID());
  }

  async function openCheckout(packageId: BillingPackageId) {
    setPending(packageId);
    setError(null);

    try {
      window.location.assign(await createCheckout(packageId, requestKey(packageId)));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The billing request failed.");
      setPending(null);
    }
  }

  useEffect(() => {
    if (!autoPackage) return;
    const controller = new AbortController();
    void createCheckout(autoPackage, requestKey(autoPackage), controller.signal)
      .then((url) => window.location.assign(url))
      .catch((caught) => {
        if (controller.signal.aborted) return;
        setPending(null);
        setError(
          caught instanceof Error
            ? caught.message
            : "The billing request failed.",
        );
      });
    return () => controller.abort();
  }, [autoPackage]);

  async function openPortal() {
    setPending("portal");
    setError(null);
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      if (!response.ok) throw new Error(await readError(response));
      const body = (await response.json()) as { url?: string };
      if (!body.url) throw new Error("Billing history was unavailable.");
      window.location.assign(body.url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The billing request failed.");
      setPending(null);
    }
  }

  async function redeemPromo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending("promo");
    setError(null);
    setPromoMessage(null);

    try {
      const response = await fetch("/api/billing/promo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: promoCode }),
      });
      if (!response.ok) throw new Error(await readError(response));

      const body = (await response.json()) as {
        creditsGranted?: number;
      };
      const creditsGranted = body.creditsGranted ?? 2;
      setPromoCode("");
      setPromoMessage(
        `${creditsGranted} free run credits were added to your account.`,
      );
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "The promo code could not be redeemed.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 lg:grid-cols-3">
        {packages.map((billingPackage) => {
          const recommended = billingPackage.id === "three";
          return (
            <Card
              key={billingPackage.id}
              className={recommended ? "border border-accent/20 bg-tint" : "bg-white"}
            >
              <CardContent className="flex h-full flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">{billingPackage.name}</p>
                    <p className="mt-2 text-3xl font-semibold tracking-[-0.04em] text-ink">{billingPackage.price}</p>
                  </div>
                  {recommended ? <Badge variant="success">For retesting</Badge> : null}
                </div>
                <p className="mt-3 min-h-10 text-xs leading-5 text-muted">{billingPackage.description}</p>
                <p className="mt-3 flex items-center gap-2 text-xs text-slate-700">
                  <Check className="size-3.5 text-accent" />
                  {billingPackage.credits} run credit{billingPackage.credits === 1 ? "" : "s"}
                </p>
                <Button
                  className="mt-5 w-full"
                  variant={recommended ? "default" : "secondary"}
                  type="button"
                  disabled={!billingConfigured || pending !== null}
                  onClick={() => void openCheckout(billingPackage.id)}
                >
                  {pending === billingPackage.id ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : (
                    <CreditCard aria-hidden="true" />
                  )}
                  Buy package
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card>
        <CardContent className="p-5">
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(event) => void redeemPromo(event)}
          >
            <label className="flex-1 text-xs font-medium text-slate-700">
              Promo code
              <Input
                className="mt-2"
                value={promoCode}
                onChange={(event) => setPromoCode(event.target.value)}
                placeholder="Enter code"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                maxLength={64}
                disabled={pending !== null}
                required
              />
            </label>
            <Button
              type="submit"
              variant="secondary"
              disabled={pending !== null || !promoCode.trim()}
            >
              {pending === "promo" ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Tag aria-hidden="true" />
              )}
              Redeem
            </Button>
          </form>
          {promoMessage ? (
            <p aria-live="polite" className="mt-3 text-sm text-accent">
              {promoMessage}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-3 text-xs leading-5 text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>One credit runs the complete benchmark. Purchased credits are valid for 12 months.</p>
        {hasCustomer ? (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            disabled={!billingConfigured || pending !== null}
            onClick={() => void openPortal()}
          >
            {pending === "portal" ? <LoaderCircle className="animate-spin" /> : <ReceiptText />}
            Billing history
          </Button>
        ) : null}
      </div>

      {!billingConfigured ? (
        <p className="text-sm leading-5 text-amber-900">Payments are awaiting Stripe configuration.</p>
      ) : null}
      <p aria-live="polite" className="min-h-5 text-sm text-red-700">{error}</p>
    </div>
  );
}
