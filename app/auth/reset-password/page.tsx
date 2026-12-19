import Link from "next/link";

import { RecoveryForm } from "@/components/recovery-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

import { AuthShell } from "../auth-shell";

export const metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
    recover?: string | string[];
  }>;
}) {
  const { token, error, recover } = await searchParams;
  const resetToken =
    typeof token === "string" && token.length <= 2048 && error === undefined
      ? token.trim()
      : "";

  return (
    <AuthShell>
      <Card className="w-full max-w-md shadow-xl shadow-ink/10">
        <CardHeader>
          <CardTitle as="h1" className="text-2xl">
            {resetToken ? "Choose a new password" : "Reset link unavailable"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {resetToken ? (
            <RecoveryForm
              token={resetToken}
              recoverPurchase={recover === "1"}
            />
          ) : (
            <div className="space-y-5">
              <p className="text-sm leading-6 text-muted">
                This link is invalid or expired. Request another link and use
                the most recent email.
              </p>
              <Button className="w-full" asChild>
                <Link
                  href={
                    recover === "1"
                      ? "/auth/forgot-password?recover=1"
                      : "/auth/forgot-password"
                  }
                >
                  Request a new reset link
                </Link>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </AuthShell>
  );
}
