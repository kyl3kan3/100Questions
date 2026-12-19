import type { Metadata } from "next";

import { AuthForm } from "@/components/auth-form";
import { absoluteUrl } from "@/lib/site";

import { AuthShell } from "../auth-shell";
import { getAuthFormContext, type AuthPageProps } from "../form-context";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your private 100 Questions workspace to run AI visibility benchmarks, review source-backed results, and manage reports.",
  alternates: { canonical: absoluteUrl("/auth/sign-in") },
  // Intentionally excluded from search: this is a private sign-in form with
  // no unique content for searchers. Links remain followable so the utility
  // page does not block internal link discovery.
  robots: { index: false, follow: true },
};

export default async function SignInPage({ searchParams }: AuthPageProps) {
  const context = await getAuthFormContext(await searchParams);

  return (
    <AuthShell>
      <AuthForm mode="sign-in" {...context} />
    </AuthShell>
  );
}
