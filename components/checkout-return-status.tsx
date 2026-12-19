"use client";

import { CheckCircle2, Info } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { AnalyticsEvent } from "@/components/analytics-event";
import { Card, CardContent } from "@/components/ui/card";

type CheckoutReturnStatusProps = {
  state: string | null;
  checkoutSessionId: string | null;
};

export function CheckoutReturnStatus({
  state,
  checkoutSessionId,
}: CheckoutReturnStatusProps) {
  const router = useRouter();
  const hasSessionId = Boolean(checkoutSessionId);

  useEffect(() => {
    if (state !== "success" || !hasSessionId) {
      return;
    }

    const timers = [2_000, 5_000, 10_000].map((delay) =>
      window.setTimeout(() => router.refresh(), delay),
    );

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [hasSessionId, router, state]);

  if (state !== "success" && state !== "cancelled") {
    return null;
  }

  const completed = state === "success" && hasSessionId;

  return (
    <>
      {completed && checkoutSessionId ? (
        <AnalyticsEvent
          event="purchase_completed"
          onceKey={`purchase:${checkoutSessionId}`}
          properties={{ checkout_flow: "account" }}
        />
      ) : null}
      <Card
        className={`mb-6 ${
          completed
            ? "border-emerald-200 bg-emerald-50"
            : "border-line bg-white"
        }`}
      >
        <CardContent className="flex items-start gap-3 py-4 text-sm">
          {completed ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-700" />
          ) : (
            <Info className="mt-0.5 size-4 shrink-0 text-muted" />
          )}
          <div>
            <p className={completed ? "text-emerald-800" : "text-ink"}>
              {completed
                ? "Checkout completed. Stripe is confirming your run credit."
                : "Checkout was cancelled. You were not charged."}
            </p>
            {completed ? (
              <p className="mt-1 text-xs leading-5 text-muted">
                This page refreshes while the signed webhook grants the credit.
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </>
  );
}
