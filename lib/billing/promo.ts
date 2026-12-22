import "server-only";

import { createHash } from "node:crypto";

import { sql } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { environmentValue } from "@/lib/environment";

export const PROMO_CREDIT_GRANT = 2;
const DEFAULT_MAX_REDEMPTIONS = 50;

export type PromoRedemptionResult =
  | "redeemed"
  | "already_redeemed"
  | "fully_claimed"
  | "invalid";

function normalizePromoCode(code: string): string {
  return code.trim().toLowerCase();
}

/** The active code is configuration, not source. Leaving it unset turns promotions off. */
function activePromoCode(): string | null {
  return normalizePromoCode(environmentValue("PROMO_CODE") ?? "") || null;
}

function maxRedemptions(): number {
  const configured = Number(
    environmentValue("PROMO_MAX_REDEMPTIONS") ?? DEFAULT_MAX_REDEMPTIONS,
  );
  return Number.isSafeInteger(configured) && configured >= 0
    ? configured
    : DEFAULT_MAX_REDEMPTIONS;
}

function promoExternalReference(promoCode: string, userId: string): string {
  const userFingerprint = createHash("sha256")
    .update(userId)
    .digest("hex")
    .slice(0, 32);

  return `promo:${promoCode}:${userFingerprint}`;
}

function promoExpirationDate(now = new Date()): Date {
  const expiresAt = new Date(now);
  expiresAt.setUTCFullYear(expiresAt.getUTCFullYear() + 1);
  return expiresAt;
}

export async function redeemPromoCode({
  userId,
  code,
}: {
  userId: string;
  code: string;
}): Promise<PromoRedemptionResult> {
  if (!userId.trim() || userId.length > 255) {
    throw new Error("Invalid user ID");
  }

  const promoCode = activePromoCode();
  if (!promoCode || normalizePromoCode(code) !== promoCode) {
    return "invalid";
  }

  const reference = promoExternalReference(promoCode, userId);
  const db = getDb();
  // The lock serializes redemptions of one code, so simultaneous requests
  // cannot all read a count below the limit and overshoot it.
  const [, result] = await db.batch([
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${`promo:${promoCode}`}::text, 0))
    `),
    db.execute<{ redeemed: boolean; already_redeemed: boolean }>(sql`
      WITH existing_grant AS MATERIALIZED (
        SELECT 1 FROM credit_ledger WHERE external_reference = ${reference}
      ),
      claimed AS MATERIALIZED (
        SELECT count(*) AS total
        FROM credit_ledger
        WHERE starts_with(external_reference, ${`promo:${promoCode}:`}::text)
      ),
      new_grant AS (
        INSERT INTO credit_ledger (
          user_id,
          amount,
          type,
          external_reference,
          metadata,
          expires_at
        )
        SELECT
          ${userId},
          ${PROMO_CREDIT_GRANT}::integer,
          'purchase'::credit_ledger_type,
          ${reference},
          jsonb_build_object('source', 'promo_code', 'promo_code', ${promoCode}::text),
          ${promoExpirationDate().toISOString()}::timestamptz
        FROM claimed
        WHERE claimed.total < ${maxRedemptions()}::integer
          AND NOT EXISTS (SELECT 1 FROM existing_grant)
        ON CONFLICT (external_reference) DO NOTHING
        RETURNING id
      )
      SELECT
        EXISTS (SELECT 1 FROM new_grant) AS redeemed,
        EXISTS (SELECT 1 FROM existing_grant) AS already_redeemed
    `),
  ]);

  const outcome = result.rows[0];
  if (outcome?.redeemed) return "redeemed";
  return outcome?.already_redeemed ? "already_redeemed" : "fully_claimed";
}
