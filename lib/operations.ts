import "server-only";
import { environmentValue } from "@/lib/environment";
import { matchesUserIdAllowlist } from "@/lib/access-policy";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

export function isOperationsUser(userId: string) {
  return matchesUserIdAllowlist(userId, environmentValue("OPERATIONS_USER_IDS"));
}

export async function getOperationsSnapshot() {
  const db = getDb();
  const [runs, providers, failures, billing] = await Promise.all([
    db.execute<{
      status: string;
      count: number;
      cost: number;
      actual_count: number;
    }>(sql`
      SELECT status, count(*)::int AS count, coalesce(avg(actual_cost_micros), 0)::float8 AS cost,
        count(*) FILTER (WHERE cost_provenance IN ('gateway_actual', 'provider_reported'))::int AS actual_count
      FROM runs WHERE created_at >= now() - interval '30 days' GROUP BY status ORDER BY status`),
    db.execute<{ provider: string; planned: number; eligible: number }>(sql`
      SELECT j.provider, count(*)::int AS planned, count(*) FILTER (WHERE r.score_eligible)::int AS eligible
      FROM provider_jobs j JOIN runs ON runs.id = j.run_id LEFT JOIN results r ON r.job_id = j.id
      WHERE runs.created_at >= now() - interval '30 days' AND runs.evidence_expired_at IS NULL GROUP BY j.provider ORDER BY j.provider`),
    db.execute<{ code: string; count: number }>(sql`
      SELECT coalesce(failure_code, 'unknown') AS code, count(*)::int AS count FROM runs
      WHERE failure_code IS NOT NULL AND created_at >= now() - interval '30 days'
      GROUP BY failure_code ORDER BY count DESC LIMIT 10`),
    db.execute<{
      unclaimed: number;
      billing_failed: number;
      dispatch_failed: number;
      stale_runs: number;
    }>(sql`
      SELECT (SELECT count(*)::int FROM guest_purchases WHERE claimed_by IS NULL) AS unclaimed,
        (SELECT count(*)::int FROM billing_events WHERE status = 'failed') AS billing_failed,
        (SELECT count(*)::int FROM workflow_dispatches WHERE status = 'failed') AS dispatch_failed,
        (SELECT count(*)::int FROM runs WHERE status IN ('queued','generating','querying','analyzing') AND updated_at < now() - interval '2 hours') AS stale_runs`),
  ]);
  return {
    runs: runs.rows,
    providers: providers.rows,
    failures: failures.rows,
    billing: billing.rows[0],
  };
}
