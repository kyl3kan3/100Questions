import { assertUserId, assertRunId } from "./credit-validation";
export {
  prepareIntroductoryCheckoutClaim,
  persistIntroductoryCheckoutSession,
  recordIntroductoryCheckoutSessionState,
  type PreparedIntroductoryCheckoutClaim,
} from "./introductory-claims";
import "server-only";

import { eq, sql } from "drizzle-orm";

import {
  availableCreditBalanceSql,
  availableCreditPurchaseSql,
  consumableCreditPurchaseSql,
  revocableCreditPurchaseSql,
} from "./credit-lot-sql";
import { getDb } from "@/lib/db";
import { billingCustomers, billingEvents, creditLedger } from "@/lib/db/schema";

export { isStripeCheckoutConfigured } from "@/lib/billing/stripe";

type RunCreditParams = {
  userId: string;
  runId: string;
};

type ReserveCreditParams = RunCreditParams & {
  externalReference?: string;
};

type ReleaseCreditParams = RunCreditParams & {
  reason: string;
};

export type BillingEventStatus =
  | "received"
  | "processing"
  | "processed"
  | "ignored"
  | "failed";

type BillingEventInput = {
  stripeEventId: string;
  eventType: string;
  status: BillingEventStatus;
  livemode: boolean;
  apiVersion: string | null;
  failureCode?: string;
  failureMessage?: string;
};

type StripePurchaseInput = {
  stripeEventId: string;
  eventType: string;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId: string;
  stripeCustomerId: string | null;
  userId: string;
  credits: number;
  packageId: string;
  grantVersion: string;
  introductory: boolean;
  introductoryClaimId?: string | null;
  expiresAt: Date;
  livemode: boolean;
  apiVersion: string | null;
};

type StripeReversalInput = {
  stripeEventId: string;
  eventType: string;
  stripePaymentIntentId: string;
  ledgerReference: string;
  reason: "refund" | "dispute";
  livemode: boolean;
  apiVersion: string | null;
};

type StripeRestorationInput = {
  stripeEventId: string;
  eventType: string;
  stripePaymentIntentId: string;
  disputeId: string;
  livemode: boolean;
  apiVersion: string | null;
};

function normalizeReference(reference: string): string {
  const normalized = reference.trim();

  if (!normalized || normalized.length > 240) {
    throw new Error("Invalid external credit reference");
  }

  return normalized;
}

function sanitizeText(value: string | undefined, maxLength: number) {
  const normalized = value?.trim();
  return normalized ? normalized.slice(0, maxLength) : null;
}

export async function getCreditBalance(userId: string): Promise<number> {
  const result = await getDb().execute<{ balance: number | string }>(sql`
    SELECT ${availableCreditBalanceSql(userId)} AS balance
  `);

  return Number(result.rows[0]?.balance ?? 0);
}

export async function hasPurchasedCredits(userId: string): Promise<boolean> {
  assertUserId(userId);
  const [purchase] = await getDb()
    .select({ id: creditLedger.id })
    .from(creditLedger)
    .where(
      sql`${creditLedger.userId} = ${userId}
        AND ${creditLedger.type} = 'purchase'::credit_ledger_type
        AND ${creditLedger.stripeCheckoutSessionId} IS NOT NULL`,
    )
    .limit(1);

  return Boolean(purchase);
}

/**
 * Atomically checks the user's ledger balance and reserves one run credit.
 * A per-user transaction advisory lock serializes competing reservations.
 * Repeating the same reservation returns true without another debit.
 */
export async function reserveCreditForRun({
  userId,
  runId,
  externalReference,
}: ReserveCreditParams): Promise<boolean> {
  assertUserId(userId);
  assertRunId(runId);

  const reference = normalizeReference(
    externalReference || `run:${runId}:reserve`,
  );
  const db = getDb();
  const query = sql`
    WITH existing_reservation AS MATERIALIZED (
      SELECT ledger.user_id, ledger.run_id, ledger.type
      FROM credit_ledger AS ledger
      WHERE ledger.external_reference = ${reference}
      LIMIT 1
    ),
    available_purchase AS MATERIALIZED (
      SELECT ${availableCreditPurchaseSql(userId)}::uuid AS id
    ),
    owned_run AS MATERIALIZED (
      SELECT run.id
      FROM runs AS run
      WHERE run.id = ${runId}::uuid
        AND run.user_id = ${userId}
      LIMIT 1
    ),
    new_reservation AS (
      INSERT INTO credit_ledger (
        user_id,
        amount,
        type,
        run_id,
        funding_purchase_id,
        external_reference,
        metadata
      )
      SELECT
        ${userId},
        -1,
        'reserve'::credit_ledger_type,
        owned_run.id,
        available_purchase.id,
        ${reference},
        jsonb_build_object('state', 'reserved')
      FROM available_purchase
      CROSS JOIN owned_run
      WHERE available_purchase.id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM existing_reservation)
      ON CONFLICT DO NOTHING
      RETURNING id
    )
    SELECT (
      EXISTS (SELECT 1 FROM new_reservation)
      OR EXISTS (
        SELECT 1
        FROM existing_reservation
        WHERE existing_reservation.user_id = ${userId}
          AND existing_reservation.run_id = ${runId}::uuid
          AND existing_reservation.type = 'reserve'::credit_ledger_type
      )
    ) AS accepted
  `;
  const [, result] = await db.batch([
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${userId}::text, 0))
    `),
    db.execute<{ accepted: boolean }>(query),
  ]);

  return Boolean(result.rows[0]?.accepted);
}

/** Marks a reserved credit consumed without changing the already-debited balance. */
export async function consumeReservedCreditForRun({
  userId,
  runId,
}: RunCreditParams): Promise<boolean> {
  assertUserId(userId);
  assertRunId(runId);

  const reference = `run:${runId}:consume`;
  const db = getDb();
  const query = sql`
    WITH existing_action AS MATERIALIZED (
      SELECT ledger.user_id, ledger.run_id, ledger.type
      FROM credit_ledger AS ledger
      WHERE ledger.external_reference = ${reference}
      LIMIT 1
    ),
    reservation AS MATERIALIZED (
      SELECT ledger.funding_purchase_id
      FROM credit_ledger AS ledger
      WHERE ledger.user_id = ${userId}
        AND ledger.run_id = ${runId}::uuid
        AND ledger.type = 'reserve'::credit_ledger_type
      LIMIT 1
    ),
    release AS MATERIALIZED (
      SELECT 1
      FROM credit_ledger AS ledger
      WHERE ledger.user_id = ${userId}
        AND ledger.run_id = ${runId}::uuid
        AND ledger.type = 'release'::credit_ledger_type
      LIMIT 1
    ),
    new_action AS (
      INSERT INTO credit_ledger (
        user_id,
        amount,
        type,
        run_id,
        funding_purchase_id,
        external_reference,
        metadata
      )
      SELECT
        ${userId},
        0,
        'consume'::credit_ledger_type,
        ${runId}::uuid,
        reservation.funding_purchase_id,
        ${reference},
        jsonb_build_object('state', 'consumed')
      FROM reservation
      WHERE EXISTS (SELECT 1 FROM reservation)
        AND ${consumableCreditPurchaseSql(sql`reservation.funding_purchase_id`)}
        AND NOT EXISTS (SELECT 1 FROM release)
        AND NOT EXISTS (SELECT 1 FROM existing_action)
      ON CONFLICT DO NOTHING
      RETURNING id
    )
    SELECT (
      EXISTS (SELECT 1 FROM new_action)
      OR EXISTS (
        SELECT 1
        FROM existing_action
        WHERE existing_action.user_id = ${userId}
          AND existing_action.run_id = ${runId}::uuid
          AND existing_action.type = 'consume'::credit_ledger_type
      )
    ) AS accepted
  `;
  const [, result] = await db.batch([
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${userId}::text, 0))
    `),
    db.execute<{ accepted: boolean }>(query),
  ]);

  return Boolean(result.rows[0]?.accepted);
}

/** Releases a reservation only if no paid provider work has consumed it. */
export async function releaseReservedCreditForRun({
  userId,
  runId,
  reason,
}: ReleaseCreditParams): Promise<boolean> {
  assertUserId(userId);
  assertRunId(runId);

  const normalizedReason = reason.trim().slice(0, 160);

  if (!normalizedReason) {
    throw new Error("A credit release reason is required");
  }

  const reference = `run:${runId}:release`;
  const db = getDb();
  const query = sql`
    WITH existing_action AS MATERIALIZED (
      SELECT ledger.user_id, ledger.run_id, ledger.type
      FROM credit_ledger AS ledger
      WHERE ledger.external_reference = ${reference}
      LIMIT 1
    ),
    reservation AS MATERIALIZED (
      SELECT ledger.amount, ledger.funding_purchase_id
      FROM credit_ledger AS ledger
      WHERE ledger.user_id = ${userId}
        AND ledger.run_id = ${runId}::uuid
        AND ledger.type = 'reserve'::credit_ledger_type
      LIMIT 1
    ),
    consumption AS MATERIALIZED (
      SELECT 1
      FROM credit_ledger AS ledger
      WHERE ledger.user_id = ${userId}
        AND ledger.run_id = ${runId}::uuid
        AND ledger.type = 'consume'::credit_ledger_type
      LIMIT 1
    ),
    new_action AS (
      INSERT INTO credit_ledger (
        user_id,
        amount,
        type,
        run_id,
        funding_purchase_id,
        external_reference,
        metadata
      )
      SELECT
        ${userId},
        -reservation.amount,
        'release'::credit_ledger_type,
        ${runId}::uuid,
        reservation.funding_purchase_id,
        ${reference},
        jsonb_build_object('state', 'released', 'reason', ${normalizedReason}::text)
      FROM reservation
      WHERE EXISTS (SELECT 1 FROM reservation)
        AND NOT EXISTS (SELECT 1 FROM consumption)
        AND NOT EXISTS (SELECT 1 FROM existing_action)
      ON CONFLICT DO NOTHING
      RETURNING id
    )
    SELECT (
      EXISTS (SELECT 1 FROM new_action)
      OR EXISTS (
        SELECT 1
        FROM existing_action
        WHERE existing_action.user_id = ${userId}
          AND existing_action.run_id = ${runId}::uuid
          AND existing_action.type = 'release'::credit_ledger_type
      )
    ) AS accepted
  `;
  const [, result] = await db.batch([
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${userId}::text, 0))
    `),
    db.execute<{ accepted: boolean }>(query),
  ]);

  return Boolean(result.rows[0]?.accepted);
}

export async function getBillingCustomerForUser(
  userId: string,
): Promise<string | null> {
  assertUserId(userId);

  const [customer] = await getDb()
    .select({ stripeCustomerId: billingCustomers.stripeCustomerId })
    .from(billingCustomers)
    .where(eq(billingCustomers.userId, userId))
    .limit(1);

  return customer?.stripeCustomerId ?? null;
}

export async function upsertBillingCustomer({
  userId,
  stripeCustomerId,
}: {
  userId: string;
  stripeCustomerId: string;
}): Promise<void> {
  assertUserId(userId);

  const normalizedCustomerId = normalizeReference(stripeCustomerId);

  await getDb()
    .insert(billingCustomers)
    .values({
      userId,
      stripeCustomerId: normalizedCustomerId,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: billingCustomers.userId,
      set: {
        stripeCustomerId: normalizedCustomerId,
        updatedAt: new Date(),
      },
    });
}

export async function recordBillingEvent({
  stripeEventId,
  eventType,
  status,
  livemode,
  apiVersion,
  failureCode,
  failureMessage,
}: BillingEventInput): Promise<boolean> {
  const [event] = await getDb()
    .insert(billingEvents)
    .values({
      stripeEventId,
      eventType,
      status,
      livemode,
      apiVersion,
      failureCode: sanitizeText(failureCode, 96),
      failureMessage: sanitizeText(failureMessage, 500),
      processedAt:
        status === "processed" || status === "ignored" ? new Date() : null,
      updatedAt: new Date(),
    })
    .onConflictDoNothing({ target: billingEvents.stripeEventId })
    .returning({ id: billingEvents.id });

  return Boolean(event);
}

/**
 * Persists a verified Stripe event, customer mapping, and positive ledger
 * entry in one Postgres transaction. Event ID and Checkout Session constraints
 * make retries and Stripe's related completion events exactly-once grants.
 */
export async function grantPurchasedCredits({
  stripeEventId,
  eventType,
  stripeCheckoutSessionId,
  stripePaymentIntentId,
  stripeCustomerId,
  userId,
  credits,
  packageId,
  grantVersion,
  introductory,
  introductoryClaimId,
  expiresAt,
  livemode,
  apiVersion,
}: StripePurchaseInput): Promise<{ granted: boolean; status: string }> {
  assertUserId(userId);

  if (!Number.isSafeInteger(credits) || credits < 1 || credits > 100) {
    throw new Error("Invalid purchased credit count");
  }

  if (!packageId.trim() || packageId.length > 64) {
    throw new Error("Invalid billing package ID");
  }

  if (!grantVersion.trim() || grantVersion.length > 32) {
    throw new Error("Invalid credit grant version");
  }

  if (introductoryClaimId) {
    assertRunId(introductoryClaimId);
  }

  if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= new Date()) {
    throw new Error("Invalid credit expiration");
  }

  const reference = normalizeReference(
    `stripe:checkout:${stripeCheckoutSessionId}`,
  );
  const paymentIntentId = normalizeReference(stripePaymentIntentId);
  const db = getDb();
  const [, , , , result] = await db.batch([
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${`payment:${paymentIntentId}`}::text, 0))`,
    ),
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${stripeCheckoutSessionId}::text, 0))`,
    ),
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${userId}::text, 0))`,
    ),
    db.execute(sql`INSERT INTO billing_events (stripe_event_id, event_type, status, livemode, api_version)
      VALUES (${stripeEventId}, ${eventType}, 'processing', ${livemode}, ${apiVersion}) ON CONFLICT (stripe_event_id) DO NOTHING`),
    db.execute<{ granted: boolean; status: string }>(sql`
    WITH event_row AS MATERIALIZED (
      SELECT id, status FROM billing_events WHERE stripe_event_id = ${stripeEventId} FOR UPDATE
    ),
    eligible_event AS MATERIALIZED (
      SELECT id
      FROM event_row
      WHERE status IN (
        'received'::billing_event_status,
        'processing'::billing_event_status,
        'failed'::billing_event_status
      )
    ),
    provided_claim AS MATERIALIZED (
      SELECT claim.*
      FROM introductory_checkout_claims AS claim
      CROSS JOIN eligible_event
      WHERE ${introductory}
        AND claim.user_id = ${userId}
        AND (
          ${introductoryClaimId ?? null}::uuid IS NULL
          OR claim.id = ${introductoryClaimId ?? null}::uuid
        )
      LIMIT 1
      FOR UPDATE
    ),
    legacy_claim AS (
      INSERT INTO introductory_checkout_claims (
        user_id,
        status,
        grant_version,
        package_id,
        credits,
        stripe_customer_id,
        stripe_checkout_session_id,
        fulfilled_session_id,
        attempt,
        created_at,
        updated_at,
        fulfilled_at
      )
      SELECT
        ${userId},
        'fulfilled',
        ${grantVersion},
        ${packageId},
        ${credits},
        ${stripeCustomerId}::text,
        ${stripeCheckoutSessionId},
        ${stripeCheckoutSessionId},
        1,
        now(),
        now(),
        now()
      FROM eligible_event
      WHERE ${introductory}
        AND ${introductoryClaimId ?? null}::uuid IS NULL
        AND NOT EXISTS (SELECT 1 FROM provided_claim)
      ON CONFLICT (user_id) DO NOTHING
      RETURNING *
    ),
    resolved_claim AS MATERIALIZED (
      SELECT * FROM provided_claim
      UNION ALL
      SELECT * FROM legacy_claim
    ),
    claim_gate AS MATERIALIZED (
      SELECT (
        NOT ${introductory}
        OR EXISTS (
          SELECT 1
          FROM resolved_claim
          WHERE status <> 'fulfilled'
            OR fulfilled_session_id = ${stripeCheckoutSessionId}
        )
      ) AS allowed
    ),
    existing_purchase AS MATERIALIZED (
      SELECT ledger.id
      FROM credit_ledger AS ledger
      CROSS JOIN eligible_event
      WHERE ledger.type = 'purchase'::credit_ledger_type
        AND ledger.stripe_checkout_session_id = ${stripeCheckoutSessionId}
        AND ledger.stripe_payment_intent_id = ${paymentIntentId}
        AND ledger.user_id = ${userId}
        AND ledger.amount = ${credits}
      LIMIT 1
    ),
    grant_row AS (
      INSERT INTO credit_ledger (
        user_id,
        amount,
        type,
        stripe_checkout_session_id,
        stripe_payment_intent_id,
        external_reference,
        metadata,
        expires_at,
        created_at
      )
      SELECT
        ${userId},
        ${credits},
        'purchase'::credit_ledger_type,
        ${stripeCheckoutSessionId},
        ${paymentIntentId},
        ${reference},
        jsonb_build_object(
          'stripe_event_id', ${stripeEventId}::text,
          'package_id', ${packageId}::text,
          'grant_version', ${grantVersion}::text,
          'introductory_claim_id', ${introductoryClaimId ?? null}::text
        ),
        ${expiresAt},
        now()
      FROM eligible_event
      CROSS JOIN claim_gate
      WHERE claim_gate.allowed
      ON CONFLICT DO NOTHING
      RETURNING id
    ),
    customer_record AS (
      INSERT INTO billing_customers (
        user_id,
        stripe_customer_id,
        created_at,
        updated_at
      )
      SELECT ${userId}, ${stripeCustomerId}::text, now(), now()
      FROM eligible_event
      CROSS JOIN claim_gate
      WHERE ${stripeCustomerId}::text IS NOT NULL
        AND claim_gate.allowed
        AND EXISTS (SELECT 1 FROM grant_row)
      ON CONFLICT (user_id) DO UPDATE
      SET stripe_customer_id = excluded.stripe_customer_id,
          updated_at = now()
      RETURNING id
    ),
    fulfilled_claim AS (
      UPDATE introductory_checkout_claims AS claim
      SET
        status = 'fulfilled',
        stripe_customer_id =
          coalesce(${stripeCustomerId}::text, claim.stripe_customer_id),
        stripe_checkout_session_id = ${stripeCheckoutSessionId},
        fulfilled_session_id = ${stripeCheckoutSessionId},
        fulfilled_at = coalesce(claim.fulfilled_at, now()),
        updated_at = now()
      FROM resolved_claim
      WHERE ${introductory}
        AND claim.id = resolved_claim.id
        AND EXISTS (SELECT 1 FROM provided_claim)
        AND (SELECT allowed FROM claim_gate)
        AND (
          EXISTS (SELECT 1 FROM grant_row)
          OR EXISTS (SELECT 1 FROM existing_purchase)
        )
      RETURNING claim.id
    ),
    processed_event AS (
      UPDATE billing_events AS event
      SET status = CASE
            WHEN claim_gate.allowed
              AND (
                EXISTS (SELECT 1 FROM grant_row)
                OR EXISTS (SELECT 1 FROM existing_purchase)
              )
              THEN 'processed'::billing_event_status
            ELSE 'failed'::billing_event_status
          END,
          failure_code = CASE
            WHEN NOT claim_gate.allowed THEN 'introductory_claim_already_fulfilled'
            WHEN NOT EXISTS (SELECT 1 FROM grant_row) AND NOT EXISTS (SELECT 1 FROM existing_purchase)
              THEN 'purchase_reference_conflict'
          END,
          failure_message = CASE
            WHEN NOT claim_gate.allowed THEN 'Missing or already fulfilled introductory claim'
            WHEN NOT EXISTS (SELECT 1 FROM grant_row) AND NOT EXISTS (SELECT 1 FROM existing_purchase)
              THEN 'Payment references do not match the existing purchase'
          END,
          processed_at = CASE
            WHEN claim_gate.allowed
              AND (
                EXISTS (SELECT 1 FROM grant_row)
                OR EXISTS (SELECT 1 FROM existing_purchase)
              )
              THEN now()
            ELSE NULL
          END,
          updated_at = now()
      FROM eligible_event, claim_gate
      WHERE event.id = eligible_event.id
      RETURNING event.status
    )
    SELECT
      EXISTS (SELECT 1 FROM grant_row) AS granted,
      coalesce(
        (SELECT status::text FROM processed_event LIMIT 1),
        (SELECT status::text FROM event_row LIMIT 1)
      ) AS status,
      (SELECT count(*) FROM customer_record) AS customer_records,
      (SELECT count(*) FROM fulfilled_claim) AS fulfilled_claims
  `),
  ]);

  return {
    granted: Boolean(result.rows[0]?.granted),
    status: result.rows[0]?.status ?? "failed",
  };
}

/**
 * Revokes as many still-unspent credits as possible after a verified full
 * refund or newly opened dispute. The purchase remains immutable in the
 * ledger; a negative adjustment records the compensating action. Stripe event
 * IDs make retries idempotent, and a user advisory lock serializes the balance
 * calculation with run reservations.
 */
export async function reversePurchasedCredits({
  stripeEventId,
  eventType,
  stripePaymentIntentId,
  ledgerReference,
  reason,
  livemode,
  apiVersion,
}: StripeReversalInput): Promise<{
  processed: boolean;
  reversedCredits: number;
}> {
  const paymentIntentId = normalizeReference(stripePaymentIntentId);
  const externalReference = normalizeReference(ledgerReference);
  const db = getDb();
  const [purchaseOwner] = await db
    .select({ userId: creditLedger.userId })
    .from(creditLedger)
    .where(eq(creditLedger.stripePaymentIntentId, paymentIntentId))
    .limit(1);

  if (!purchaseOwner) {
    await recordBillingEvent({
      stripeEventId,
      eventType,
      status: "failed",
      livemode,
      apiVersion,
      failureCode: "purchase_not_found",
      failureMessage: "No credit purchase matched the Stripe PaymentIntent",
    });
    return { processed: false, reversedCredits: 0 };
  }

  const query = sql`
    WITH event_row AS MATERIALIZED (
      SELECT id, status FROM billing_events WHERE stripe_event_id = ${stripeEventId} FOR UPDATE
    ),
    eligible_event AS MATERIALIZED (
      SELECT id FROM event_row
      WHERE status IN (
        'received'::billing_event_status,
        'processing'::billing_event_status,
        'failed'::billing_event_status
      )
    ),
    purchase AS MATERIALIZED (
      ${revocableCreditPurchaseSql(paymentIntentId)}
    ),
    reversal AS (
      INSERT INTO credit_ledger (
        user_id, amount, type, funding_purchase_id, external_reference,
        metadata, created_at
      )
      SELECT
        purchase.user_id,
        -CASE
          WHEN purchase.expires_at > now() THEN
            purchase.revocable_credits
          ELSE 0
        END,
        'adjustment'::credit_ledger_type,
        purchase.id,
        ${externalReference},
        jsonb_build_object(
          'stripe_event_id', ${stripeEventId}::text,
          'stripe_payment_intent_id', ${paymentIntentId}::text,
          'reason', ${reason}::text
        ),
        now()
      FROM purchase
      CROSS JOIN eligible_event
      ON CONFLICT DO NOTHING
      RETURNING -amount AS reversed_credits
    ),
    finalized_event AS (
      UPDATE billing_events AS event
      SET
        status = CASE
          WHEN EXISTS (SELECT 1 FROM purchase)
            THEN 'processed'::billing_event_status
          ELSE 'failed'::billing_event_status
        END,
        failure_code = CASE
          WHEN EXISTS (SELECT 1 FROM purchase) THEN NULL
          ELSE 'purchase_not_found'
        END,
        failure_message = CASE
          WHEN EXISTS (SELECT 1 FROM purchase) THEN NULL
          ELSE 'No credit purchase matched the Stripe PaymentIntent'
        END,
        processed_at = CASE
          WHEN EXISTS (SELECT 1 FROM purchase) THEN now()
          ELSE NULL
        END,
        updated_at = now()
      FROM eligible_event
      WHERE event.id = eligible_event.id
      RETURNING event.status
    )
    SELECT
      coalesce(
        (SELECT status::text FROM finalized_event LIMIT 1),
        (SELECT status::text FROM event_row LIMIT 1)
      ) AS status,
      coalesce((SELECT reversed_credits FROM reversal LIMIT 1), 0)::integer
        AS reversed_credits
  `;
  const [, , , , result] = await db.batch([
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${`payment:${paymentIntentId}`}::text, 0))`,
    ),
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${stripeEventId}::text, 0))
    `),
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(user_id::text, 0)) FROM credit_ledger WHERE stripe_payment_intent_id = ${paymentIntentId}
    `),
    db.execute(sql`INSERT INTO billing_events (stripe_event_id, event_type, status, livemode, api_version)
      VALUES (${stripeEventId}, ${eventType}, 'processing', ${livemode}, ${apiVersion}) ON CONFLICT (stripe_event_id) DO NOTHING`),
    db.execute<{
      status: BillingEventStatus;
      reversed_credits: number | string;
    }>(query),
  ]);

  const row = result.rows[0];

  return {
    processed: row?.status === "processed",
    reversedCredits: Number(row?.reversed_credits ?? 0),
  };
}

/** Restores exactly the credits frozen when Stripe reinstates dispute funds. */
export async function restoreDisputedCredits({
  stripeEventId,
  eventType,
  stripePaymentIntentId,
  disputeId,
  livemode,
  apiVersion,
}: StripeRestorationInput): Promise<{
  processed: boolean;
  restoredCredits: number;
}> {
  const paymentIntentId = normalizeReference(stripePaymentIntentId);
  const withdrawalReference = normalizeReference(
    `stripe:dispute:${disputeId}:withdrawn`,
  );
  const restorationReference = normalizeReference(
    `stripe:dispute:${disputeId}:reinstated`,
  );
  const db = getDb();
  const [purchaseOwner] = await db
    .select({ userId: creditLedger.userId })
    .from(creditLedger)
    .where(eq(creditLedger.stripePaymentIntentId, paymentIntentId))
    .limit(1);

  if (!purchaseOwner) {
    await recordBillingEvent({
      stripeEventId,
      eventType,
      status: "failed",
      livemode,
      apiVersion,
      failureCode: "purchase_not_found",
      failureMessage: "No credit purchase matched the Stripe PaymentIntent",
    });
    return { processed: false, restoredCredits: 0 };
  }

  const query = sql`
    WITH event_row AS MATERIALIZED (
      SELECT id, status FROM billing_events WHERE stripe_event_id = ${stripeEventId} FOR UPDATE
    ),
    eligible_event AS MATERIALIZED (
      SELECT id FROM event_row
      WHERE status IN (
        'received'::billing_event_status,
        'processing'::billing_event_status,
        'failed'::billing_event_status
      )
    ),
    withdrawal AS MATERIALIZED (
      SELECT
        ledger.user_id,
        -ledger.amount AS reversed_credits,
        purchase.id AS purchase_id,
        purchase.expires_at
      FROM credit_ledger AS ledger
      INNER JOIN credit_ledger AS purchase
        ON purchase.stripe_payment_intent_id = ${paymentIntentId}
       AND purchase.type = 'purchase'::credit_ledger_type
       AND ledger.funding_purchase_id = purchase.id
       AND ledger.user_id = purchase.user_id
      CROSS JOIN eligible_event
      WHERE ledger.external_reference = ${withdrawalReference}
        AND ledger.type = 'adjustment'::credit_ledger_type
      LIMIT 1
    ),
    restoration AS (
      INSERT INTO credit_ledger (
        user_id, amount, type, funding_purchase_id, external_reference,
        metadata, created_at
      )
      SELECT
        withdrawal.user_id,
        CASE
          WHEN withdrawal.expires_at > now() AND NOT EXISTS (
            SELECT 1 FROM credit_ledger AS refund
            WHERE refund.funding_purchase_id = withdrawal.purchase_id
              AND refund.type = 'adjustment'::credit_ledger_type
              AND refund.metadata->>'reason' = 'refund'
          ) THEN withdrawal.reversed_credits
          ELSE 0
        END,
        'adjustment'::credit_ledger_type,
        withdrawal.purchase_id,
        ${restorationReference},
        jsonb_build_object(
          'stripe_event_id', ${stripeEventId}::text,
          'stripe_payment_intent_id', ${paymentIntentId}::text,
          'stripe_dispute_id', ${disputeId}::text,
          'withdrawal_reference', ${withdrawalReference}::text,
          'reason', 'dispute_reinstated'
        ),
        now()
      FROM withdrawal
      ON CONFLICT DO NOTHING
      RETURNING amount AS restored_credits
    ),
    finalized_event AS (
      UPDATE billing_events AS event
      SET
        status = CASE
          WHEN EXISTS (SELECT 1 FROM withdrawal)
            THEN 'processed'::billing_event_status
          ELSE 'failed'::billing_event_status
        END,
        failure_code = CASE
          WHEN EXISTS (SELECT 1 FROM withdrawal) THEN NULL
          ELSE 'dispute_withdrawal_not_found'
        END,
        failure_message = CASE
          WHEN EXISTS (SELECT 1 FROM withdrawal) THEN NULL
          ELSE 'No prior credit freeze matched the Stripe dispute'
        END,
        processed_at = CASE
          WHEN EXISTS (SELECT 1 FROM withdrawal) THEN now()
          ELSE NULL
        END,
        updated_at = now()
      FROM eligible_event
      WHERE event.id = eligible_event.id
      RETURNING event.status
    )
    SELECT
      coalesce(
        (SELECT status::text FROM finalized_event LIMIT 1),
        (SELECT status::text FROM event_row LIMIT 1)
      ) AS status,
      coalesce((SELECT restored_credits FROM restoration LIMIT 1), 0)::integer
        AS restored_credits
  `;
  const [, , , , result] = await db.batch([
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${`payment:${paymentIntentId}`}::text, 0))`,
    ),
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(${stripeEventId}::text, 0))
    `),
    db.execute(sql`
      SELECT pg_advisory_xact_lock(hashtextextended(user_id::text, 0)) FROM credit_ledger WHERE stripe_payment_intent_id = ${paymentIntentId}
    `),
    db.execute(sql`INSERT INTO billing_events (stripe_event_id, event_type, status, livemode, api_version)
      VALUES (${stripeEventId}, ${eventType}, 'processing', ${livemode}, ${apiVersion}) ON CONFLICT (stripe_event_id) DO NOTHING`),
    db.execute<{
      status: BillingEventStatus;
      restored_credits: number | string;
    }>(query),
  ]);
  const row = result.rows[0];

  return {
    processed: row?.status === "processed",
    restoredCredits: Number(row?.restored_credits ?? 0),
  };
}
