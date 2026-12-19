"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  requestPasswordRecovery,
  resetAccountPassword,
  sendAccountVerification,
  type RecoveryState,
} from "@/app/auth/recovery-actions";
import { PrivateLink } from "@/components/private-link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function RecoveryForm({
  token,
  verify = false,
  recoverPurchase = false,
}: {
  token?: string;
  verify?: boolean;
  recoverPurchase?: boolean;
}) {
  const [state, action, pending] = useActionState<RecoveryState, FormData>(
    verify
      ? sendAccountVerification
      : token
        ? resetAccountPassword
        : requestPasswordRecovery,
    {},
  );

  const signInHref = recoverPurchase
    ? "/auth/sign-in?next=/billing/recover"
    : "/auth/sign-in";
  const forgotHref = recoverPurchase
    ? "/auth/forgot-password?recover=1"
    : "/auth/forgot-password";

  if (state.complete) {
    return (
      <div className="space-y-5">
        <p role="status" className="text-sm leading-6 text-emerald-800">
          {state.message}
        </p>
        <Button asChild className="w-full">
          <Link href={signInHref}>Sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-5">
      {recoverPurchase && !token && (
        <input type="hidden" name="recover" value="1" />
      )}
      {token ? (
        <>
          <input type="hidden" name="token" value={token} />
          <div className="space-y-2">
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              minLength={8}
              maxLength={128}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm new password</Label>
            <Input
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={128}
              required
            />
          </div>
        </>
      ) : !verify ? (
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            maxLength={254}
            required
          />
        </div>
      ) : null}
      {state.error && (
        <p role="alert" className="text-sm leading-6 text-red-700">
          {state.error}
        </p>
      )}
      {state.message && (
        <p
          role="status"
          className="rounded-xl bg-tint p-4 text-sm leading-6 text-ink"
        >
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="w-full">
        {pending
          ? "Please wait…"
          : verify
            ? state.message
              ? "Resend verification email"
              : "Send verification email"
            : token
              ? "Update password"
              : state.message
                ? "Send another reset link"
                : "Email reset link"}
      </Button>
      {verify ? (
        <p className="text-center text-sm">
          <PrivateLink
            className="text-accent underline-offset-4 hover:underline"
            href="/billing/recover"
          >
            I’ve verified my email
          </PrivateLink>
        </p>
      ) : (
        <div className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm">
          <Link
            className="text-accent underline-offset-4 hover:underline"
            href={signInHref}
          >
            Back to sign in
          </Link>
          {token && (
            <Link
              className="text-accent underline-offset-4 hover:underline"
              href={forgotHref}
            >
              Request a new link
            </Link>
          )}
        </div>
      )}
    </form>
  );
}
