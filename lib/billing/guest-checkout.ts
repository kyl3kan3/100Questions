import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { and, eq, isNull, sql } from "drizzle-orm";
import type Stripe from "stripe";
import { grantPurchasedCredits } from "@/lib/billing/credits";
import {
  CREDIT_VALIDITY_MONTHS,
  getFrozenCreditGrant,
} from "@/lib/billing/packages";
import { getStripe } from "@/lib/billing/stripe";
import { getDb } from "@/lib/db";
import { creditLedger, guestPurchases } from "@/lib/db/schema";

export class GuestPurchaseReviewError extends Error {}

export const GUEST_CHECKOUT_COOKIE = "guest_checkout_token";
const SESSION_PATTERN = /^cs_(?:test_|live_)?[A-Za-z0-9_]+$/;
export const normalizePurchaseEmail = (value: string) =>
  value.trim().toLowerCase();
export function hashGuestCheckoutToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
function tokenMatches(token: string | undefined, expected: string | undefined) {
  if (!token || !expected || !/^[a-f0-9]{64}$/.test(expected)) return false;
  return timingSafeEqual(
    Buffer.from(hashGuestCheckoutToken(token), "hex"),
    Buffer.from(expected, "hex"),
  );
}
const objectId = (value: string | { id: string } | null) =>
  typeof value === "string" ? value : (value?.id ?? null);

// An inaccessible holding account lets refunds reconcile before account setup.
export async function recordGuestPurchase(session: Stripe.Checkout.Session) {
  if (
    session.metadata?.guestCheckout !== "true" ||
    session.mode !== "payment" ||
    session.payment_status !== "paid"
  )
    return;
  const email = normalizePurchaseEmail(
    session.customer_details?.email || session.customer_email || "",
  );
  const grant = getFrozenCreditGrant(
    session.metadata.creditGrantVersion || "",
    session.metadata.billingPackage || "",
  );
  const intent = objectId(session.payment_intent);
  if (
    !email ||
    !grant ||
    !intent ||
    grant.packageId !== "intro" ||
    Number(session.metadata.creditGrant) !== grant.credits
  )
    throw new Error("Invalid guest purchase contract");
  // Before receipts existed, claims were credited directly to the account.
  // A replay can backfill the receipt but must never transfer that credit.
  const [legacy] = await getDb()
    .select({ userId: creditLedger.userId })
    .from(creditLedger)
    .where(and(
      eq(creditLedger.type, "purchase"),
      eq(creditLedger.stripeCheckoutSessionId, session.id),
      eq(creditLedger.stripePaymentIntentId, intent),
      sql`${creditLedger.metadata}->>'stripe_event_id' = ${`account-claim:${session.id}`}`,
    ))
    .limit(1);
  if (!legacy) {
    const expiresAt = new Date(session.created * 1000);
    expiresAt.setUTCMonth(expiresAt.getUTCMonth() + CREDIT_VALIDITY_MONTHS);
    const grantResult = await grantPurchasedCredits({
      stripeEventId: `guest-paid:${session.id}`,
      eventType: "checkout.session.guest_paid",
      stripeCheckoutSessionId: session.id,
      stripePaymentIntentId: intent,
      stripeCustomerId: null,
      userId: `guest:${session.id}`,
      credits: grant.credits,
      packageId: grant.packageId,
      grantVersion: grant.version,
      introductory: false,
      introductoryClaimId: null,
      expiresAt,
      livemode: session.livemode,
      apiVersion: null,
    });
    if (grantResult.status === "failed")
      throw new Error("Guest payment fulfillment failed");
  }
  await getDb()
    .insert(guestPurchases)
    .values({
      sessionId: session.id,
      email,
      paymentIntentId: intent,
      customerId: objectId(session.customer),
      claimedBy: legacy?.userId,
    })
    .onConflictDoNothing();
}

export type GuestCheckoutSummary =
  | { state: "invalid" | "processing" }
  | { state: "paid"; email: string };
export async function getGuestCheckoutSummary(
  sessionId: string,
  token: string | undefined,
  verifiedEmail?: string,
): Promise<GuestCheckoutSummary> {
  if (!SESSION_PATTERN.test(sessionId) || (!token && !verifiedEmail))
    return { state: "invalid" };
  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  const email = normalizePurchaseEmail(
    session.customer_details?.email || session.customer_email || "",
  );
  if (
    session.metadata?.guestCheckout !== "true" ||
    !(
      tokenMatches(token, session.metadata.guestCheckoutTokenHash) ||
      (verifiedEmail && email === normalizePurchaseEmail(verifiedEmail))
    )
  )
    return { state: "invalid" };
  if (session.mode !== "payment" || session.payment_status !== "paid")
    return { state: "processing" };
  return email ? { state: "paid", email } : { state: "invalid" };
}

export async function claimGuestCheckout({
  sessionId,
  token,
  userId,
  userEmail,
  emailVerified = false,
}: {
  sessionId: string;
  token?: string;
  userId: string;
  userEmail: string;
  emailVerified?: boolean;
}) {
  if (!emailVerified)
    throw new Error("Verify your account email before claiming this purchase.");
  const summary = await getGuestCheckoutSummary(sessionId, token, userEmail);
  if (
    summary.state !== "paid" ||
    summary.email !== normalizePurchaseEmail(userEmail)
  )
    throw new Error(
      "Sign in with the email used for payment to claim this purchase.",
    );
  const stripeSession = await getStripe().checkout.sessions.retrieve(sessionId);
  await recordGuestPurchase(stripeSession);
  const paymentIntentId = objectId(stripeSession.payment_intent);
  const db = getDb();
  const [, , , result] = await db.batch([
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${`payment:${paymentIntentId}`}::text, 0))`,
    ),
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${`guest:${sessionId}`}::text, 0))`,
    ),
    db.execute(
      sql`SELECT pg_advisory_xact_lock(hashtextextended(${userId}::text, 0))`,
    ),
    db.execute<{ claimed: string | null }>(sql`
      WITH receipt AS MATERIALIZED (
        SELECT * FROM guest_purchases WHERE session_id = ${sessionId} AND email = ${normalizePurchaseEmail(userEmail)} FOR UPDATE
      ), eligible AS MATERIALIZED (
        SELECT * FROM receipt WHERE claimed_by IS NULL AND (EXISTS (SELECT 1 FROM credit_ledger WHERE stripe_checkout_session_id = ${sessionId} AND user_id = ${userId}) OR (NOT EXISTS (
          SELECT 1 FROM credit_ledger WHERE user_id = ${userId} AND type = 'purchase' AND stripe_checkout_session_id IS NOT NULL
        ) AND NOT EXISTS (SELECT 1 FROM introductory_checkout_claims WHERE user_id = ${userId} AND status = 'fulfilled')))
      ), claim AS (
        UPDATE guest_purchases SET claimed_by = ${userId} WHERE session_id IN (SELECT session_id FROM eligible) RETURNING *
      ), transfer AS (
        UPDATE credit_ledger SET user_id = ${userId} WHERE user_id = ${`guest:${sessionId}`} AND EXISTS (SELECT 1 FROM claim) RETURNING id
      ), intro AS (
        INSERT INTO introductory_checkout_claims (user_id, status, grant_version, package_id, credits, fulfilled_session_id, fulfilled_at)
        SELECT ${userId}, 'fulfilled', 'v2', 'intro', 1, ${sessionId}, now() FROM claim
        ON CONFLICT (user_id) DO UPDATE SET status = 'fulfilled', fulfilled_session_id = excluded.fulfilled_session_id, fulfilled_at = now()
      ), customer AS (
        INSERT INTO billing_customers (user_id, stripe_customer_id)
        SELECT ${userId}, customer_id FROM claim WHERE customer_id IS NOT NULL ON CONFLICT DO NOTHING
      ) SELECT coalesce((SELECT claimed_by FROM claim), (SELECT claimed_by FROM receipt)) AS claimed
    `),
  ]);
  if (result.rows[0]?.claimed !== userId)
    throw new GuestPurchaseReviewError(
      "This introductory purchase needs support review because this account has already purchased credits. Your payment is recorded; contact support for reconciliation.",
    );
  return {
    credits: 1,
    tokenMatched: tokenMatches(token, stripeSession.metadata?.guestCheckoutTokenHash),
  };
}

export async function listUnclaimedPurchases(email: string) {
  return getDb()
    .select({
      sessionId: guestPurchases.sessionId,
      createdAt: guestPurchases.createdAt,
    })
    .from(guestPurchases)
    .where(
      and(
        eq(guestPurchases.email, normalizePurchaseEmail(email)),
        isNull(guestPurchases.claimedBy),
      ),
    )
    .limit(20);
}
