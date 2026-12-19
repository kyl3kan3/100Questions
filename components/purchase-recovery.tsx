"use client";

import Link from "next/link";
import { useActionState } from "react";

import { recoverPurchase } from "@/app/billing/recover/actions";
import { Button } from "@/components/ui/button";

export function PurchaseRecovery({ sessionId }: { sessionId: string }) {
  const [state, action, pending] = useActionState<{ error?: string }, FormData>(
    recoverPurchase,
    {},
  );

  return (
    <form action={action}>
      <input type="hidden" name="sessionId" value={sessionId} />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Recovering…" : "Add this purchase to my account"}
      </Button>
      {state.error && (
        <p role="alert" className="mt-3 text-sm leading-6 text-red-700">
          {state.error}{" "}
          <Link
            className="text-accent underline underline-offset-4"
            href="/support"
          >
            Get help
          </Link>
        </p>
      )}
    </form>
  );
}
