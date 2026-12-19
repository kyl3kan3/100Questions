import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { CancelRunButton } from "@/components/cancel-run-button";
import { DeleteRunButton } from "@/components/delete-run-button";
import { ReportActions } from "@/components/report-actions";
import { RunWorkspace } from "@/components/run-workspace";
import { RetainedSummary } from "@/components/retained-summary";
import { RunProgress } from "@/components/run-progress";
import { Button } from "@/components/ui/button";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { getRunForUser, toPublicRun } from "@/lib/runs";

export const metadata: Metadata = {
  title: "Benchmark run",
  alternates: { canonical: null },
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default async function RunPage({ params }: { params: Promise<{ runId: string }> }) {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect("/auth/sign-in");
  }

  const { runId } = await params;
  const run = await getRunForUser(runId, user.id);

  if (!run) {
    notFound();
  }

  const active = ["queued", "generating", "querying", "analyzing"].includes(
    run.status,
  );
  const reportReady = ["complete", "partial"].includes(run.status);

  return (
    <main className="min-h-screen bg-background text-ink">
      <AppHeader email={user.email} userId={user.id} />
      <div className="page-shell py-8 md:py-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/dashboard"><ArrowLeft /> Dashboard</Link>
          </Button>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {reportReady && <ReportActions runId={run.id} evidenceExpired={Boolean(run.evidenceExpiredAt)} />}
            {active ? <CancelRunButton runId={run.id} /> : <DeleteRunButton runId={run.id} />}
          </div>
        </div>
        <div className="min-w-0">
          {!run.evidenceExpiredAt && (active || reportReady) && (
            <p className="mb-4 text-sm text-muted">
              Raw evidence expires {run.retentionExpiresAt.toLocaleDateString("en-US", { dateStyle: "medium" })}.{" "}
              {run.retainSummary ? "Questions and summary scores stay available until you delete this benchmark." : "Export your report before this date."}
            </p>
          )}
          {run.evidenceExpiredAt ? <RetainedSummary runId={run.id} subjectName={run.subjectName} summary={run.summarySnapshot} hasBaseline={Boolean(run.baselineRunId)} /> : <RunProgress
            initialRun={{
              ...toPublicRun(run),
              createdAt: run.createdAt.toISOString(),
            }}
          />}
          {reportReady && <RunWorkspace runId={run.id} archived={Boolean(run.evidenceExpiredAt)} />}
        </div>
      </div>
    </main>
  );
}
