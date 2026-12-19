import type { Metadata } from "next";

import { AuthForm } from "@/components/auth-form";
import { AnalyticsEvent } from "@/components/analytics-event";
import { absoluteUrl } from "@/lib/site";

import { AuthShell } from "../auth-shell";
import { getAuthFormContext, type AuthPageProps } from "../form-context";

export const metadata: Metadata = {
  title: "Create an account",
  description:
    "Create a private 100 Questions workspace to benchmark your brand across leading AI answer engines and receive a source-backed report.",
  alternates: { canonical: absoluteUrl("/auth/sign-up") },
  robots: { index: false, follow: true },
};

export default async function SignUpPage({ searchParams }: AuthPageProps) {
  const context = await getAuthFormContext(await searchParams);

  return (
    <AuthShell>
      <AnalyticsEvent
        event="signup_started"
        properties={
          context.packageId ? { package_id: context.packageId } : undefined
        }
      />
      <AuthForm mode="sign-up" {...context} />
    </AuthShell>
  );
}
