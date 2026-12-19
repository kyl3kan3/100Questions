"use client";

import { ArrowRight, LoaderCircle } from "lucide-react";
import { type ReactNode, useState } from "react";

import { checkoutRequestKey, clearCheckoutRequestKey } from "@/lib/billing/browser-attempt";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import type { BillingPackageId } from "@/lib/billing/packages";

type MarketingCheckoutButtonProps = {
  website?: string;
  source?: string;
  buttonClassName?: string;
  className?: string;
  label?: ReactNode;
  packageId?: BillingPackageId;
  showInlineError?: boolean;
  size?: "default" | "sm" | "lg";
  variant?: "default" | "secondary";
};

function signUpPath(packageId: BillingPackageId): string {
  return `/auth/sign-up?package=${encodeURIComponent(packageId)}`;
}

export function MarketingCheckoutButton({
  website,
  source,
  buttonClassName,
  className,
  label = "Run my first audit — $9",
  packageId = "intro",
  showInlineError = true,
  size = "lg",
  variant = "default",
}: MarketingCheckoutButtonProps) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function redirectToSignUp() {
    window.location.assign(signUpPath(packageId));
  }

  async function startCheckout() {
    setPending(true);
    setError(null);
    trackEvent("checkout_started", {
      package_id: packageId,
      account_state: "guest",
      source,
    });

    try {
      const requestCheckout = async () => {
        const response = await fetch("/api/billing/checkout", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Idempotency-Key": checkoutRequestKey(),
          },
          body: JSON.stringify({ packageId, website, source }),
        });
        const body = (await response.json().catch(() => null)) as {
          url?: string;
          error?: string;
          code?: string;
        } | null;
        return { response, body };
      };
      let { response, body } = await requestCheckout();

      if (body?.code === "checkout_expired") {
        clearCheckoutRequestKey();
        ({ response, body } = await requestCheckout());
      }
      if (response.status === 503 || response.status === 401) {
        redirectToSignUp();
        return;
      }

      if (!response.ok || !body?.url) {
        throw new Error(body?.error || "Checkout is temporarily unavailable.");
      }

      window.location.assign(body.url);
    } catch (caught) {
      if (!showInlineError) {
        redirectToSignUp();
        return;
      }

      setError(
        caught instanceof Error
          ? caught.message
          : "Checkout is temporarily unavailable.",
      );
      setPending(false);
    }
  }

  return (
    <div className={className}>
      <Button
        className={`w-full ${buttonClassName || ""}`}
        size={size}
        variant={variant}
        type="button"
        disabled={pending}
        onClick={() => void startCheckout()}
      >
        {pending ? (
          <>
            <LoaderCircle className="animate-spin" aria-hidden="true" />
            Opening secure checkout…
          </>
        ) : (
          <>
            {label} <ArrowRight aria-hidden="true" />
          </>
        )}
      </Button>
      {showInlineError && error ? (
        <p className="mt-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
