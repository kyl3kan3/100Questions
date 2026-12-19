import "server-only";
import { and, eq, gt, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { readinessCache } from "@/lib/db/schema";
import type { AiReadinessResult } from "@/lib/ai-readiness";
export async function cachedReadiness(domain: string) {
  const [cached] = await getDb()
    .select()
    .from(readinessCache)
    .where(
      and(
        eq(readinessCache.domain, domain),
        gt(readinessCache.expiresAt, new Date()),
      ),
    );
  return cached?.payload ?? null;
}
export async function acquireReadinessLease(domain: string) {
  const db = getDb();
  const [, result] = await db.batch([
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended('readiness-concurrency',0))`,
    ),
    db.execute(sql`INSERT INTO readiness_cache (domain, expires_at, lease_until)
      SELECT ${domain}, now(), now() + interval '3 minutes'
      WHERE (SELECT count(*) FROM readiness_cache WHERE lease_until > now()) < 8
      ON CONFLICT (domain) DO UPDATE SET lease_until = excluded.lease_until
      WHERE readiness_cache.expires_at <= now() AND (readiness_cache.lease_until IS NULL OR readiness_cache.lease_until <= now())
      RETURNING domain`),
  ]);
  return result.rows.length === 1;
}
export async function finishReadiness(
  domain: string,
  payload?: AiReadinessResult,
) {
  await getDb()
    .update(readinessCache)
    .set({
      leaseUntil: null,
      ...(payload ? { payload, expiresAt: new Date(Date.now() + 600000) } : {}),
    })
    .where(eq(readinessCache.domain, domain));
}
