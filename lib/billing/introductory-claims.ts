import "server-only";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { assertUserId, assertRunId } from "./credit-validation";
type PrepareIntroductoryCheckoutClaimInput = {
  userId: string;
  packageId: string;
  grantVersion: string;
  credits: number;
  stripePriceId: string;
  stripeCustomerId: string;
  successUrl: string;
  cancelUrl: string;
  checkoutMetadata: Record<string, string>;
};

export type PreparedIntroductoryCheckoutClaim =
  | { state: "unavailable" }
  | { state: "fulfilled" }
  | { state: "payment_pending" }
  | {
      state: "reuse";
      claimId: string;
      credits: number;
      stripeCheckoutSessionId: string;
      checkoutUrl: string;
    }
  | {
      state: "create";
      claimId: string;
      attempt: number;
      userId: string;
      packageId: string;
      grantVersion: string;
      credits: number;
      stripePriceId: string;
      stripeCustomerId: string;
      successUrl: string;
      cancelUrl: string;
      checkoutMetadata: Record<string, string>;
    };

export async function prepareIntroductoryCheckoutClaim({
  userId,
  packageId,
  grantVersion,
  credits,
  stripePriceId,
  stripeCustomerId,
  successUrl,
  cancelUrl,
  checkoutMetadata,
}: PrepareIntroductoryCheckoutClaimInput): Promise<PreparedIntroductoryCheckoutClaim> {
  assertUserId(userId);
  if (
    !packageId.trim() ||
    !grantVersion.trim() ||
    !stripePriceId.trim() ||
    !stripeCustomerId.trim() ||
    !Number.isSafeInteger(credits) ||
    credits < 1
  ) {
    throw new Error("Invalid introductory Checkout claim");
  }

  const db = getDb();
  const query = sql`
    WITH previous_purchase AS (
      SELECT 1
      FROM credit_ledger
      WHERE user_id = ${userId}
        AND type = 'purchase'::credit_ledger_type
        AND stripe_checkout_session_id IS NOT NULL
      LIMIT 1
    ),
    inserted_claim AS (
      INSERT INTO introductory_checkout_claims (
        user_id,
        status,
        grant_version,
        package_id,
        credits,
        stripe_price_id,
        stripe_customer_id,
        success_url,
        cancel_url,
        checkout_metadata,
        attempt,
        created_at,
        updated_at
      )
      SELECT
        ${userId},
        'creating',
        ${grantVersion},
        ${packageId},
        ${credits},
        ${stripePriceId},
        ${stripeCustomerId},
        ${successUrl},
        ${cancelUrl},
        ${JSON.stringify(checkoutMetadata)}::jsonb,
        1,
        now(),
        now()
      WHERE NOT EXISTS (SELECT 1 FROM previous_purchase)
      ON CONFLICT (user_id) DO NOTHING
      RETURNING *
    ),
    locked_claim AS MATERIALIZED (
      SELECT claim.*
      FROM introductory_checkout_claims AS claim
      WHERE claim.user_id = ${userId}
        AND (claim.status = 'fulfilled' OR NOT EXISTS (SELECT 1 FROM previous_purchase))
      FOR UPDATE
    ),
    rotated_claim AS (
      UPDATE introductory_checkout_claims AS claim
      SET
        status = 'creating',
        grant_version = ${grantVersion},
        package_id = ${packageId},
        credits = ${credits},
        stripe_price_id = ${stripePriceId},
        stripe_customer_id = ${stripeCustomerId},
        success_url = ${successUrl},
        cancel_url = ${cancelUrl},
        checkout_metadata = ${JSON.stringify(checkoutMetadata)}::jsonb,
        attempt = claim.attempt + 1,
        stripe_checkout_session_id = NULL,
        stripe_checkout_url = NULL,
        stripe_session_expires_at = NULL,
        updated_at = now()
      FROM locked_claim
      WHERE claim.id = locked_claim.id
        AND locked_claim.status = 'retryable'
      RETURNING claim.*
    ),
    effective_claim AS (
      SELECT * FROM rotated_claim
      UNION ALL
      SELECT * FROM inserted_claim
      UNION ALL
      SELECT locked_claim.*
      FROM locked_claim
      WHERE NOT EXISTS (SELECT 1 FROM rotated_claim)
        AND NOT EXISTS (SELECT 1 FROM inserted_claim)
    )
    SELECT
      id,
      user_id,
      status,
      grant_version,
      package_id,
      credits,
      stripe_price_id,
      stripe_customer_id,
      success_url,
      cancel_url,
      checkout_metadata,
      attempt,
      stripe_checkout_session_id,
      stripe_checkout_url
    FROM effective_claim
    LIMIT 1
  `;
  const [, result] = await db.batch([
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${userId}::text, 0))
    `),
    db.execute<{
      id: string;
      user_id: string;
      status:
        | "creating"
        | "open"
        | "payment_pending"
        | "retryable"
        | "fulfilled";
      grant_version: string;
      package_id: string;
      credits: number | string;
      stripe_price_id: string | null;
      stripe_customer_id: string | null;
      success_url: string | null;
      cancel_url: string | null;
      checkout_metadata: Record<string, string>;
      attempt: number | string;
      stripe_checkout_session_id: string | null;
      stripe_checkout_url: string | null;
    }>(query),
  ]);
  const claim = result.rows[0];

  if (!claim) return { state: "unavailable" };
  if (claim.status === "fulfilled") return { state: "fulfilled" };
  if (claim.status === "payment_pending") return { state: "payment_pending" };
  if (claim.status === "open") {
    if (!claim.stripe_checkout_session_id || !claim.stripe_checkout_url) {
      throw new Error("Open introductory Checkout Session is incomplete");
    }
    return {
      state: "reuse",
      claimId: claim.id,
      credits: Number(claim.credits),
      stripeCheckoutSessionId: claim.stripe_checkout_session_id,
      checkoutUrl: claim.stripe_checkout_url,
    };
  }
  if (
    !claim.stripe_price_id ||
    !claim.stripe_customer_id ||
    !claim.success_url ||
    !claim.cancel_url
  ) {
    throw new Error("Introductory Checkout claim snapshot is incomplete");
  }

  return {
    state: "create",
    claimId: claim.id,
    attempt: Number(claim.attempt),
    userId: claim.user_id,
    packageId: claim.package_id,
    grantVersion: claim.grant_version,
    credits: Number(claim.credits),
    stripePriceId: claim.stripe_price_id,
    stripeCustomerId: claim.stripe_customer_id,
    successUrl: claim.success_url,
    cancelUrl: claim.cancel_url,
    checkoutMetadata: claim.checkout_metadata,
  };
}

export async function persistIntroductoryCheckoutSession({
  claimId,
  userId,
  attempt,
  stripeCheckoutSessionId,
  checkoutUrl,
  expiresAt,
}: {
  claimId: string;
  userId: string;
  attempt: number;
  stripeCheckoutSessionId: string;
  checkoutUrl: string;
  expiresAt: Date;
}) {
  assertRunId(claimId);
  assertUserId(userId);
  const result = await getDb().execute<{
    stripe_checkout_url: string;
  }>(sql`
    UPDATE introductory_checkout_claims
    SET
      status = 'open',
      stripe_checkout_session_id = ${stripeCheckoutSessionId},
      stripe_checkout_url = ${checkoutUrl},
      stripe_session_expires_at = ${expiresAt},
      updated_at = now()
    WHERE id = ${claimId}::uuid
      AND user_id = ${userId}
      AND attempt = ${attempt}
      AND status IN ('creating', 'open')
      AND (
        stripe_checkout_session_id IS NULL
        OR stripe_checkout_session_id = ${stripeCheckoutSessionId}
      )
    RETURNING stripe_checkout_url
  `);
  const persistedUrl = result.rows[0]?.stripe_checkout_url;

  if (!persistedUrl) {
    throw new Error("Introductory Checkout Session could not be persisted");
  }

  return persistedUrl;
}

export async function recordIntroductoryCheckoutSessionState({
  claimId,
  userId,
  stripeCheckoutSessionId,
  state,
}: {
  claimId: string;
  userId: string;
  stripeCheckoutSessionId: string;
  state: "payment_pending" | "retryable";
}) {
  assertRunId(claimId);
  assertUserId(userId);
  await getDb().execute(sql`
    UPDATE introductory_checkout_claims
    SET
      status = ${state},
      stripe_checkout_session_id =
        CASE WHEN ${state} = 'retryable' THEN NULL
          ELSE stripe_checkout_session_id END,
      stripe_checkout_url =
        CASE WHEN ${state} = 'retryable' THEN NULL
          ELSE stripe_checkout_url END,
      stripe_session_expires_at =
        CASE WHEN ${state} = 'retryable' THEN NULL
          ELSE stripe_session_expires_at END,
      updated_at = now()
    WHERE id = ${claimId}::uuid
      AND user_id = ${userId}
      AND stripe_checkout_session_id = ${stripeCheckoutSessionId}
      AND status <> 'fulfilled'
  `);
}
