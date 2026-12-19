import "server-only";

import { sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import type { NotifiableRunStatus } from "./run-notification-content";
import { sendRunNotificationEmail } from "./send-run-notification";

// Read the current owner and terminal state together. A notification never
// accepts an email address from the client or from a saved benchmark brief.
export async function notifyRunOwner(runId: string) {
  const { rows } = await getDb().execute<{
    email: string;
    subject_name: string;
    status: NotifiableRunStatus;
  }>(sql`
    SELECT u.email, r.subject_name, r.status
    FROM runs r
    JOIN neon_auth."user" u ON u.id::text = r.user_id
    WHERE r.id = ${runId}::uuid
      AND r.status IN ('complete', 'partial', 'failed', 'cancelled')
      AND nullif(trim(u.email), '') IS NOT NULL
  `);
  const run = rows[0];
  if (!run) return;

  return sendRunNotificationEmail({
    runId,
    recipientEmail: run.email.trim(),
    subjectName: run.subject_name,
    status: run.status,
  });
}

// An external cancellation can stop the workflow before its final step.
// Both paths reuse the same Resend idempotency key for this run and status.
export async function notifyCancelledRun(runId: string) {
  try {
    await notifyRunOwner(runId);
  } catch {
    console.error("[notifications] Could not deliver cancellation notice", { runId });
  }
}
