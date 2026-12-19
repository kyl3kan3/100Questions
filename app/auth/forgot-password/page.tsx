import { RecoveryForm } from "@/components/recovery-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { AuthShell } from "../auth-shell";

export const metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
};

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ recover?: string | string[] }>;
}) {
  const { recover } = await searchParams;
  return (
    <AuthShell>
      <Card className="w-full max-w-md shadow-xl shadow-ink/10">
        <CardHeader>
          <CardTitle as="h1" className="text-2xl">
            Reset your password
          </CardTitle>
          <CardDescription>
            Enter the email you use for 100 Questions. We’ll send you a link to
            choose a new password.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RecoveryForm recoverPurchase={recover === "1"} />
        </CardContent>
      </Card>
    </AuthShell>
  );
}
