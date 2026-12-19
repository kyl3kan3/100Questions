import { environmentValue, applicationOrigin } from "@/lib/environment";
import "server-only";
import { and, eq, inArray, isNull, lte, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  runs,
  providerJobs,
  results,
  actionRecommendations,
  reportShares,
} from "@/lib/db/schema";
import { getRunResultsForUser } from "@/lib/runs";
import { summarizeBenchmark } from "@/lib/benchmark-comparison";

export async function expireRunEvidence() {
  const db = getDb();
  // Clear expired entries before the potentially lengthy report archive pass.
  // A worker can still hold the lease while replacing an expired scan.
  await db.batch([
    db.execute(sql`DELETE FROM readiness_cache
      WHERE expires_at <= now() AND (lease_until IS NULL OR lease_until <= now())`),
    db.execute(sql`DELETE FROM request_budgets WHERE expires_at <= now()`),
    db.delete(reportShares).where(lte(reportShares.expiresAt, new Date())),
  ]);
  const expired = await db
    .select()
    .from(runs)
    .where(
      and(
        lte(runs.retentionExpiresAt, new Date()),
        isNull(runs.evidenceExpiredAt),
        inArray(runs.status, ["complete", "partial", "failed", "cancelled"]),
      ),
    )
    .limit(50);
  let archived = 0;
  let deleted = 0;
  for (const run of expired) {
    if (!run.retainSummary) {
      await db.delete(runs).where(and(eq(runs.id, run.id), eq(runs.retainSummary, false)));
      deleted++;
      continue;
    }
    const payload = await getRunResultsForUser(run.id, run.userId);
    if (!payload) continue;
    await db.batch([
      db
        .update(runs)
        .set({
          summarySnapshot: summarizeBenchmark(payload),
          evidenceExpiredAt: new Date(),
          failureMessage: null,
        })
        .where(and(eq(runs.id, run.id), isNull(runs.evidenceExpiredAt))),
      db
        .delete(results)
        .where(
          inArray(
            results.jobId,
            db
              .select({ id: providerJobs.id })
              .from(providerJobs)
              .where(eq(providerJobs.runId, run.id)),
          ),
        ),
      db.update(providerJobs).set({ errorMessage: null }).where(eq(providerJobs.runId, run.id)),
      db
        .update(actionRecommendations)
        .set({ evidenceResultIds: [], sourceUrls: [] })
        .where(eq(actionRecommendations.runId, run.id)),
      db.delete(reportShares).where(eq(reportShares.runId, run.id)),
    ]);
    archived++;
  }
  return { archived, deleted };
}

export async function sendEvidenceExpiryReminders() {
  const apiKey = environmentValue("RESEND_API_KEY");
  const from = environmentValue("RUN_NOTIFICATION_FROM_EMAIL");
  if (!apiKey || !from) return 0;
  const db = getDb();
  const expiring = await db.execute<{
    id: string;
    email: string;
    retention_expires_at: string;
  }>(sql`
    SELECT runs.id, u.email, runs.retention_expires_at FROM runs
    JOIN neon_auth."user" u ON u.id::text = runs.user_id
    WHERE runs.retention_expires_at BETWEEN now() AND now() + interval '3 days'
      AND runs.expiry_reminder_sent_at IS NULL AND runs.status IN ('complete', 'partial')
      AND runs.evidence_expired_at IS NULL AND nullif(trim(u.email), '') IS NOT NULL
    ORDER BY runs.retention_expires_at, runs.id LIMIT 20
  `);
  let sent = 0;
  for (const run of expiring.rows) {
    const url = new URL(`/runs/${run.id}`, applicationOrigin()).href;
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `evidence-expiry-${run.id}`,
      },
      body: JSON.stringify({
        from,
        to: [run.email],
        subject: "Export your benchmark evidence before it expires",
        text: `Your raw answer evidence expires on ${new Date(run.retention_expires_at).toISOString().slice(0, 10)}. Export the PDF and CSV from ${url}. If you opted to retain your summary, questions and summary scores remain available for comparisons. You can delete the benchmark at any time.`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (response.ok) {
      await db
        .update(runs)
        .set({ expiryReminderSentAt: new Date() })
        .where(eq(runs.id, run.id));
      sent++;
    }
  }
  return sent;
}
