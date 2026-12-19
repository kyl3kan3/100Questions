"use client";

import Link from "next/link";
import { useActionState } from "react";

import {
  signInWithEmail,
  signUpWithEmail,
  type AuthActionState,
} from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getBillingPackage, formatPackagePrice } from "@/lib/billing/packages";

const initialState: AuthActionState = {};

type AuthFormProps = {
  mode: "sign-in" | "sign-up";
  checkoutSessionId?: string;
  email?: string;
  nextPath?: string;
  packageId?: string;
};

function FieldError({ messages }: { messages?: string[] }) {
  if (!messages?.length) {
    return null;
  }

  return (
    <p className="text-sm leading-5 text-red-700" role="alert">
      {messages[0]}
    </p>
  );
}

export function AuthForm({
  mode,
  checkoutSessionId,
  email,
  nextPath,
  packageId,
}: AuthFormProps) {
  const isSignUp = mode === "sign-up";
  const recovering = nextPath === "/billing/recover";
  const selectedPackage =
    packageId && !checkoutSessionId && !nextPath
      ? getBillingPackage(packageId)
      : undefined;
  const action = isSignUp ? signUpWithEmail : signInWithEmail;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const switchHref = (() => {
    const params = new URLSearchParams();
    if (checkoutSessionId) params.set("checkout_session", checkoutSessionId);
    if (packageId) params.set("package", packageId);
    if (nextPath) params.set("next", nextPath);
    const qs = params.toString();
    const base = isSignUp ? "/auth/sign-in" : "/auth/sign-up";
    return qs ? `${base}?${qs}` : base;
  })();

  return (
    <Card className="w-full max-w-md shadow-xl shadow-ink/10">
      <CardHeader>
        <CardTitle as="h1" className="text-2xl">
          {isSignUp ? "Create your account" : "Welcome back"}
        </CardTitle>
        <CardDescription>
          {checkoutSessionId
            ? isSignUp
              ? "Payment received. Choose a password to open the workspace tied to your payment email."
              : "Sign in with the payment email to add the purchased credit to your workspace."
            : recovering
              ? "Use the same email address you used at checkout. You’ll need to verify it to recover your purchase."
              : isSignUp
                ? selectedPackage
                  ? "Create a free account, then continue to secure checkout for your selected package."
                  : "Create a private workspace for your visibility benchmarks. No charge until you buy a credit."
                : "Sign in to run benchmarks and review your results."}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-4">
        {selectedPackage && (
          <div className="mb-5 rounded-2xl bg-tint p-4 text-sm">
            <p className="flex items-baseline justify-between gap-2 font-semibold">
              {selectedPackage.name}
              <span>{formatPackagePrice(selectedPackage.priceCents)}</span>
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">
              {selectedPackage.credits}{" "}
              {selectedPackage.credits === 1 ? "credit" : "credits"} · One-time
              payment before tax
            </p>
          </div>
        )}
        <form action={formAction} className="space-y-5" noValidate>
          {checkoutSessionId ? (
            <input
              type="hidden"
              name="checkoutSessionId"
              value={checkoutSessionId}
            />
          ) : null}
          {nextPath ? (
            <input type="hidden" name="next" value={nextPath} />
          ) : null}
          {packageId ? (
            <input type="hidden" name="package" value={packageId} />
          ) : null}
          {isSignUp ? (
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                minLength={2}
                maxLength={80}
                required
                aria-invalid={Boolean(state.fieldErrors?.name)}
                aria-describedby={
                  state.fieldErrors?.name ? "name-error" : undefined
                }
                placeholder="Alex Morgan"
              />
              <div id="name-error">
                <FieldError messages={state.fieldErrors?.name} />
              </div>
            </div>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              maxLength={254}
              required
              defaultValue={email}
              readOnly={Boolean(email)}
              aria-invalid={Boolean(state.fieldErrors?.email)}
              aria-describedby={
                state.fieldErrors?.email ? "email-error" : undefined
              }
              placeholder="you@company.com"
            />
            <div id="email-error">
              <FieldError messages={state.fieldErrors?.email} />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="password">Password</Label>
              {!isSignUp && (
                <Link
                  className="text-sm text-accent underline-offset-4 hover:underline"
                  href={
                    recovering || checkoutSessionId
                      ? "/auth/forgot-password?recover=1"
                      : "/auth/forgot-password"
                  }
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              minLength={8}
              maxLength={128}
              required
              aria-invalid={Boolean(state.fieldErrors?.password)}
              aria-describedby={
                state.fieldErrors?.password ? "password-error" : undefined
              }
              placeholder="At least 8 characters"
            />
            <div id="password-error">
              <FieldError messages={state.fieldErrors?.password} />
            </div>
          </div>

          <div
            aria-live="polite"
            className="min-h-5 text-sm leading-5 text-red-700"
          >
            {state.error}
          </div>

          <Button className="w-full" disabled={isPending} type="submit">
            {isPending
              ? isSignUp
                ? "Creating account…"
                : "Signing in…"
              : isSignUp
                ? "Create account"
                : "Sign in"}
          </Button>
        </form>

        {isSignUp && !checkoutSessionId ? (
          <p className="mt-4 text-center text-xs leading-5 text-muted">
            By creating an account, you agree to the{" "}
            <Link
              className="text-accent underline-offset-4 hover:text-blue-800 hover:underline"
              href="/terms"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              className="text-accent underline-offset-4 hover:text-blue-800 hover:underline"
              href="/privacy"
            >
              Privacy
            </Link>{" "}
            notices.
          </p>
        ) : null}

        <p className="mt-6 text-center text-sm text-muted">
          {isSignUp ? "Already have an account?" : "New to 100 Questions?"}{" "}
          <Link
            className="font-medium text-accent underline-offset-4 hover:text-blue-800 hover:underline"
            href={switchHref}
          >
            {isSignUp ? "Sign in" : "Create one"}
          </Link>
        </p>
        {!recovering && !checkoutSessionId && (
          <p className="mt-3 text-center text-sm text-muted">
            Already paid?{" "}
            <Link
              className="font-medium text-accent underline-offset-4 hover:underline"
              href="/billing/recover"
            >
              Recover your purchase
            </Link>
          </p>
        )}
      </CardContent>
    </Card>
  );
}
