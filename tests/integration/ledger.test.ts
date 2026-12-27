import { randomUUID } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { neon, neonConfig } from "@neondatabase/serverless";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { drizzle as neonDrizzle } from "drizzle-orm/neon-http";
import Stripe from "stripe";
import {
  beforeAll,
  afterAll,
  beforeEach,
  afterEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import * as schema from "../../lib/db/schema";

const state = vi.hoisted(() => ({
  db: null as unknown,
  stripeSession: {} as Record<string, unknown>,
  createSession: vi.fn(),
  user: { id: "alice", email: "alice@example.com", emailVerified: true } as {
    id: string;
    email: string;
    emailVerified: boolean;
  } | null,
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => new Map() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
vi.mock("@/lib/auth/server", () => ({
  auth: { getSession: async () => ({ data: { user: state.user } }) },
}));
vi.mock("@/lib/auth/session", () => ({
  getAuthenticatedUser: async () => state.user,
}));
vi.mock("@/lib/billing/stripe", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/billing/stripe")>()),
  getStripe: () => ({
    webhooks: stripe.webhooks,
    customers: { create: async () => ({ id: "cus_alice" }) },
    checkout: {
      sessions: {
        create: state.createSession,
        retrieve: async () => state.stripeSession,
      },
    },
  }),
}));
import { POST as createCheckout } from "../../app/api/billing/checkout/route";
import { POST as redeemPromo } from "../../app/api/billing/promo/route";
import { POST as handleWebhook } from "../../app/api/stripe/webhook/route";
import {
  getCreditBalance,
  grantPurchasedCredits,
  reserveCreditForRun,
  releaseReservedCreditForRun,
  consumeReservedCreditForRun,
  reversePurchasedCredits,
  restoreDisputedCredits,
} from "../../lib/billing/credits";
import {
  claimGuestCheckout,
  listUnclaimedPurchases,
  recordGuestPurchase,
} from "../../lib/billing/guest-checkout";
import {
  guestAttemptIdentity,
  prepareGuestAttempt,
} from "../../lib/billing/guest-attempt";
import {
  expireRunEvidence,
  sendEvidenceExpiryReminders,
} from "../../lib/retention";
import { notifyRunOwner } from "../../lib/email/notify-run-owner";
import { redeemPromoCode } from "../../lib/billing/promo";
import { takeRequestBudget } from "../../lib/request-budget";
import { acquireReadinessLease } from "../../lib/readiness-service";
import { getOperationsSnapshot } from "../../lib/operations";
import {
  GET as listProfiles,
  POST as saveProfile,
  DELETE as deleteProfile,
} from "../../app/api/profiles/route";
import {
  GET as getWorkspace,
  POST as updateWorkspace,
} from "../../app/api/runs/[id]/workspace/route";
import {
  POST as createShare,
  DELETE as revokeShare,
} from "../../app/api/runs/[id]/share/route";
import { GET as readShare } from "../../app/share/[token]/route";
import { GET as exportReport } from "../../app/api/runs/[id]/export/route";
import { cancelRunForUser, createReservedRun, getRunProgressForUser } from "../../lib/runs";
import { getRunLibrary } from "../../lib/run-library";

const connection = process.env.TEST_DATABASE_URL!;
const url = new URL(connection);
if (
  !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
  !url.pathname.startsWith("/100q_test_")
)
  throw new Error("Unsafe test database");
const pool = new Pool({ connectionString: connection, max: 12 });
const db = drizzle(pool, { schema });
const stripe = new Stripe("sk_test_local");
const webhookSecret = "whsec_local";
const defaultNeonFetch = neonConfig.fetchFunction;

// Keep Drizzle's production Neon HTTP query, batch and result mapping. Only
// replace the transport, running the serialized queries on loopback Postgres.
type NeonQuery = { query: string; params: (string | null)[] };
let localNeonRequests = 0;
async function localNeonFetch(_url: string, init: RequestInit) {
  localNeonRequests++;
  const body: NeonQuery | { queries: NeonQuery[] } = JSON.parse(
    String(init.body),
  );
  const batch = "queries" in body;
  const client = await pool.connect();
  try {
    if (batch) await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
    const results = [];
    for (const { query, params } of batch ? body.queries : [body]) {
      const { command, rowCount, fields, rows } = await client.query({
        text: query,
        values: params,
        rowMode: "array",
        // Neon decodes the raw protocol strings itself, including bool and JSONB.
        types: { getTypeParser: () => String },
      });
      results.push({ command, rowCount, fields, rows });
    }
    if (batch) await client.query("COMMIT");
    return Response.json(batch ? { results } : results[0]);
  } catch (error) {
    if (batch) await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
beforeAll(async () => {
  neonConfig.fetchFunction = localNeonFetch;
  state.db = neonDrizzle(neon("postgresql://test:test@db.invalid/100q_test"), {
    schema,
  });
  for (const file of readdirSync("drizzle")
    .filter((file) => file.endsWith(".sql"))
    .sort()) {
    for (const statement of readFileSync(`drizzle/${file}`, "utf8").split(
      "--> statement-breakpoint",
    ))
      if (statement.trim()) await pool.query(statement);
  }
}, 30000);
beforeEach(async () => {
  state.user = { id: "alice", email: "alice@example.com", emailVerified: true };
  state.stripeSession = {};
  state.createSession.mockReset().mockImplementation(createTestSession);
  vi.stubEnv("APP_URL", "http://localhost:3100");
  vi.stubEnv("VERCEL_ENV", "development");
  vi.stubEnv(
    "NEON_AUTH_COOKIE_SECRET",
    "test-cookie-secret-with-more-than-32-characters",
  );
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_local");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", webhookSecret);
  vi.stubEnv("STRIPE_AUTOMATIC_TAX", "false");
  for (const id of ["intro", "single", "three", "ten"]) {
    vi.stubEnv(`STRIPE_PRICE_${id.toUpperCase()}`, `price_${id}`);
  }
  await pool.query(
    "TRUNCATE daily_usage, runs, brand_profiles, credit_ledger, billing_events, billing_customers, introductory_checkout_claims, guest_purchases, guest_checkout_attempts, request_budgets, readiness_cache CASCADE",
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
afterAll(async () => {
  neonConfig.fetchFunction = defaultNeonFetch;
  await pool.end();
});
function purchase(userId = "alice", id = randomUUID(), credits = 1) {
  return {
    stripeEventId: `evt_${id}`,
    eventType: "checkout.session.completed",
    stripeCheckoutSessionId: `cs_test_${id}`,
    stripePaymentIntentId: `pi_${id}`,
    stripeCustomerId: null,
    userId,
    credits,
    packageId: "single",
    grantVersion: "v2",
    introductory: false,
    expiresAt: new Date(Date.now() + 86400000),
    livemode: false,
    apiVersion: null,
  };
}
async function run(
  userId = "alice",
  extra: Partial<typeof schema.runs.$inferInsert> = {},
) {
  const [run] = await db
    .insert(schema.runs)
    .values({
      userId,
      clientRequestId: randomUUID(),
      subjectName: "Example",
      canonicalDomain: "example.com",
      description: "Example service",
      market: "US",
      locale: "en-US",
      status: "complete",
      frozenModels: {
        openai: "openai/test",
        anthropic: "anthropic/test",
        google: "google/test",
        xai: "xai/test",
        analysis: "openai/test",
      },
      budgetCeilingMicros: 1000000,
      retentionExpiresAt: new Date(Date.now() + 86400000),
      ...extra,
    })
    .returning();
  return run;
}
function reversal(p: ReturnType<typeof purchase>, id = randomUUID()) {
  return {
    stripeEventId: `evt_refund_${id}`,
    eventType: "charge.refunded",
    stripePaymentIntentId: p.stripePaymentIntentId,
    ledgerReference: `refund:${p.stripePaymentIntentId}`,
    reason: "refund" as const,
    livemode: false,
    apiVersion: null,
  };
}
function createTestSession(params: Stripe.Checkout.SessionCreateParams) {
  const id = randomUUID().replaceAll("-", "");
  const created = Math.floor(Date.now() / 1000);
  state.stripeSession = {
    ...params,
    id: `cs_test_${id}`,
    created,
    expires_at: created + 3600,
    status: "open",
    payment_status: "unpaid",
    customer: params.customer ?? "cus_guest",
    customer_details: { email: "Alice@example.com" },
    payment_intent: `pi_${id}`,
    url: `https://checkout.invalid/${id}`,
    livemode: false,
  };
  return state.stripeSession;
}
function checkout(packageId: string, key: string = randomUUID()) {
  const request = post({ packageId });
  request.headers.set("idempotency-key", key);
  return createCheckout(request);
}
function paidSession() {
  return { ...state.stripeSession, status: "complete", payment_status: "paid" };
}
async function webhook(
  type: Stripe.Event.Type,
  object: object,
  id = `evt_${randomUUID()}`,
  secret = webhookSecret,
) {
  const payload = JSON.stringify({
    id,
    type,
    object: "event",
    livemode: false,
    api_version: null,
    created: Math.floor(Date.now() / 1000),
    data: { object },
  });
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret,
  });
  const result = await handleWebhook(
    new Request("http://localhost:3100/api/stripe/webhook", {
      method: "POST",
      body: payload,
      headers: { "stripe-signature": signature },
    }),
  );
  return result.status;
}
function guest() {
  const id = randomUUID().replaceAll("-", "");
  state.stripeSession = {
    id: `cs_test_${id}`,
    mode: "payment",
    payment_status: "paid",
    created: Math.floor(Date.now() / 1000),
    payment_intent: `pi_${id}`,
    customer: null,
    customer_details: { email: "Alice@example.com" },
    metadata: {
      guestCheckout: "true",
      billingPackage: "intro",
      creditGrantVersion: "v2",
      creditGrant: "1",
    },
    livemode: false,
  };
  return state.stripeSession as unknown as Stripe.Checkout.Session;
}
const context = (id: string) => ({ params: Promise.resolve({ id }) });
function post(body: unknown = {}) {
  return new Request("http://localhost:3100/api/test", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://localhost:3100",
    },
    body: JSON.stringify(body),
  });
}
async function frozenQuestions(runId: string, count = 25) {
  return db
    .insert(schema.questions)
    .values(
      Array.from({ length: count }, (_, index) => ({
        runId,
        cohort: index < 20 ? ("discovery" as const) : ("diagnostic" as const),
        category: "category",
        text: `Question ${index}?`,
        sortOrder: index,
        generatorModel: "test",
        promptVersion: "test",
        normalizedHash: String(index).padStart(64, "0"),
      })),
    )
    .returning();
}
async function reportEvidence(runId: string) {
  const [question] = await frozenQuestions(runId);
  const [job] = await db
    .insert(schema.providerJobs)
    .values({
      runId,
      questionId: question.id,
      provider: "openai",
      model: "openai/test",
      workflowStepId: randomUUID(),
      status: "succeeded",
    })
    .returning();
  const source = "https://example.com/private-source";
  const [result] = await db
    .insert(schema.results)
    .values({
      jobId: job.id,
      answerText: "Private raw answer",
      sources: [
        {
          url: source,
          title: "Source",
          snippet: null,
          publisher: null,
          publishedAt: null,
        },
      ],
      analysisVersion: "test",
      scoreEligible: true,
      targetMentioned: true,
      ownedDomainCited: true,
      groundingStatus: "grounded",
      usage: {
        inputTokens: null,
        outputTokens: null,
        totalTokens: null,
        reasoningTokens: null,
        cachedInputTokens: null,
        searchUses: null,
      },
      latencyMs: 1,
    })
    .returning();
  const [action] = await db
    .insert(schema.actionRecommendations)
    .values({
      runId,
      rank: 1,
      category: "content_gap",
      title: "Improve onboarding",
      rationale: "Internal rationale",
      action: "Publish a setup guide.",
      confidence: "high",
      evidenceResultIds: [result.id],
      sourceUrls: [source],
    })
    .returning();
  return { action, result, source };
}
function openShare(path: string) {
  const token = path.split("/").at(-1)!;
  return readShare(new Request(`http://localhost:3100${path}`), {
    params: Promise.resolve({ token }),
  });
}
describe("real PostgreSQL billing and lifecycle", () => {
  it("reads current, owner-scoped run progress in one database request", async () => {
    const { id } = await run("alice", {
      status: "querying",
      succeededProviderCalls: 9,
      failedProviderCalls: 8,
      eligibleProviderCalls: 7,
      actualCostMicros: 123,
    });
    const before = localNeonRequests;
    const empty = await getRunProgressForUser(id, "alice");
    expect(localNeonRequests - before).toBe(1);
    expect(empty).toMatchObject({
      id,
      succeededProviderCalls: 0,
      failedProviderCalls: 0,
      eligibleProviderCalls: 0,
    });
    for (const field of [
      "actualCostMicros",
      "budgetCeilingMicros",
      "costProvenance",
      "estimatedCostMicros",
    ]) {
      expect(empty).not.toHaveProperty(field);
    }

    await reportEvidence(id);
    await reportEvidence((await run("bob")).id);
    const active = localNeonRequests;
    expect(await getRunProgressForUser(id, "alice")).toMatchObject({
      id,
      succeededProviderCalls: 1,
      failedProviderCalls: 0,
      eligibleProviderCalls: 1,
    });
    expect(localNeonRequests - active).toBe(1);
    expect(await getRunProgressForUser(id, "bob")).toBeNull();
    expect(await getRunProgressForUser(randomUUID(), "alice")).toBeNull();
  });

  it("reserves paid runs once, preserves review choices, and returns only unspent credits on cancellation", async () => {
    const requestId = randomUUID();
    const brief = {
      subjectName: "Example",
      canonicalDomain: "example.com",
      description: "A project management tool for field service teams.",
      market: "Canada",
      locale: "en-CA",
      aliases: [],
      competitors: ["Other"],
      confirmedBudget: true as const,
      reviewQuestions: true,
      retainSummary: true,
      questionCount: 25,
    };
    const create = () => createReservedRun("alice", requestId, brief);
    expect((await create()).state).toBe("no_credit");
    await grantPurchasedCredits(purchase());
    const created = await create();
    if (created.state !== "created") throw new Error("paid run was not created");
    const runId = created.run.id;
    expect(created.run).toMatchObject({
      reviewQuestions: true, retainSummary: true, providerCallsPlanned: 100,
    });
    expect(await create()).toMatchObject({ state: "existing", run: { id: runId } });
    expect(await getCreditBalance("alice")).toBe(0);
    expect((await cancelRunForUser(runId, "bob")).state).toBe("not_found");
    expect(await cancelRunForUser(runId, "alice")).toMatchObject({
      state: "cancelled", creditReleased: true,
    });
    expect((await cancelRunForUser(runId, "alice")).state).toBe("not_active");
    expect(await getCreditBalance("alice")).toBe(1);

    const next = await createReservedRun("alice", randomUUID(), brief);
    if (next.state !== "created") throw new Error("replacement run was not created");
    expect(await consumeReservedCreditForRun({ userId: "alice", runId: next.run.id })).toBe(true);
    expect(await cancelRunForUser(next.run.id, "alice")).toMatchObject({
      state: "cancelled", creditReleased: false,
    });
    expect(await getCreditBalance("alice")).toBe(0);
  });

  it.each([
    ["intro", 1],
    ["single", 1],
    ["three", 3],
    ["ten", 10],
  ] as const)(
    "fulfills the %s checkout exactly once for %i credits",
    async (packageId, credits) => {
      const checkoutResponse = await checkout(packageId);
      expect(checkoutResponse.status).toBe(200);
      expect(await checkoutResponse.json()).toEqual({
        url: state.stripeSession.url,
        credits,
      });
      expect(state.stripeSession).toMatchObject({
        line_items: [{ price: `price_${packageId}`, quantity: 1 }],
        metadata: {
          billingPackage: packageId,
          creditGrant: String(credits),
          creditGrantVersion: "v2",
        },
      });
      expect(await getCreditBalance("alice")).toBe(0);
      const session = paidSession();
      expect(
        await Promise.all([
          webhook("checkout.session.completed", session, "evt_paid"),
          webhook("checkout.session.completed", session, "evt_paid"),
          webhook("checkout.session.async_payment_succeeded", session),
        ]),
      ).toEqual([200, 200, 200]);
      expect(await getCreditBalance("alice")).toBe(credits);
      expect(await db.select().from(schema.creditLedger)).toMatchObject([
        {
          userId: "alice",
          amount: credits,
          type: "purchase",
          stripeCheckoutSessionId: state.stripeSession.id,
          stripePaymentIntentId: state.stripeSession.payment_intent,
        },
      ]);
      expect(await db.select().from(schema.billingEvents)).toMatchObject([
        { status: "processed" },
        { status: "processed" },
      ]);
      if (packageId === "intro") {
        expect(
          await db.select().from(schema.introductoryCheckoutClaims),
        ).toMatchObject([
          { status: "fulfilled", fulfilledSessionId: state.stripeSession.id },
        ]);
      }
      expect((await checkout("intro")).status).toBe(409);
      expect(state.createSession).toHaveBeenCalledTimes(1);
    },
  );
  it("reuses an open intro checkout and waits for payment before granting credit", async () => {
    const first = await checkout("intro");
    expect(first.status).toBe(200);
    expect(await (await checkout("intro")).json()).toEqual(await first.json());
    expect(state.createSession).toHaveBeenCalledTimes(1);
    const unpaid = { ...state.stripeSession, status: "complete" };
    expect(await webhook("checkout.session.completed", unpaid)).toBe(200);
    expect(await getCreditBalance("alice")).toBe(0);
    expect((await checkout("intro")).status).toBe(409);
    expect(
      await webhook("checkout.session.async_payment_succeeded", paidSession()),
    ).toBe(200);
    expect(await getCreditBalance("alice")).toBe(1);
    const conflictingSession = {
      ...paidSession(),
      id: "cs_test_second",
      payment_intent: "pi_second",
    };
    expect(
      await webhook("checkout.session.completed", conflictingSession),
    ).toBe(500);
    expect(await getCreditBalance("alice")).toBe(1);
    expect(
      await db.select().from(schema.introductoryCheckoutClaims),
    ).toMatchObject([
      { status: "fulfilled", fulfilledSessionId: state.stripeSession.id },
    ]);
  });
  it("rotates a confirmed expired intro before its webhook, ignoring late expiry notifications", async () => {
    expect((await checkout("intro")).status).toBe(200);
    const expired = { ...state.stripeSession, status: "expired", url: null };
    state.stripeSession = expired;
    const retry = await checkout("intro");
    expect(retry.status).toBe(200);
    const replacement = await retry.json();
    expect(replacement.url).toBe(state.stripeSession.url);
    expect(state.createSession.mock.calls[1][1].idempotencyKey).not.toBe(
      state.createSession.mock.calls[0][1].idempotencyKey,
    );
    expect(await webhook("checkout.session.expired", expired)).toBe(200);
    expect(await (await checkout("intro")).json()).toEqual(replacement);
    expect(state.createSession).toHaveBeenCalledTimes(2);
    expect(
      await db.select().from(schema.introductoryCheckoutClaims),
    ).toMatchObject([
      {
        attempt: 2,
        status: "open",
        stripeCheckoutSessionId: state.stripeSession.id,
      },
    ]);
  });
  it("prevents an intro retry after the account has bought another package", async () => {
    expect((await checkout("intro")).status).toBe(200);
    await grantPurchasedCredits(purchase());
    state.stripeSession.status = "expired";
    expect((await checkout("intro")).status).toBe(409);
    expect(state.createSession).toHaveBeenCalledTimes(1);
  });
  it("retains the complete signed-in Checkout Session ID while payment confirmation is pending", async () => {
    expect((await checkout("intro")).status).toBe(200);
    state.stripeSession = { ...paidSession(), url: null };
    const retry = await checkout("intro");
    expect(await retry.json()).toMatchObject({
      url: `http://localhost:3100/dashboard?checkout=success&session_id=${state.stripeSession.id}`,
    });
    expect(state.createSession).toHaveBeenCalledTimes(1);
    state.createSession.mockResolvedValueOnce({
      id: "cs_test_existing",
      status: "complete",
      url: null,
    });
    expect(await (await checkout("three")).json()).toMatchObject({
      url: "http://localhost:3100/dashboard?checkout=success&session_id=cs_test_existing",
    });
    expect(await getCreditBalance("alice")).toBe(0);
  });
  it("does not turn a timed-out dashboard checkout into a guest purchase", async () => {
    state.user = null;
    const request = post({ packageId: "intro", requiresAuth: true });
    request.headers.set("idempotency-key", randomUUID());
    expect((await createCheckout(request)).status).toBe(401);
    expect(state.createSession).not.toHaveBeenCalled();
    expect(await db.select().from(schema.guestCheckoutAttempts)).toHaveLength(
      0,
    );
  });
  it("rejects bad signatures, mismatched users and inflated grants", async () => {
    expect((await checkout("three")).status).toBe(200);
    const session = paidSession();
    expect(
      await webhook(
        "checkout.session.completed",
        session,
        "evt_forged",
        "whsec_wrong",
      ),
    ).toBe(400);
    expect(await db.select().from(schema.billingEvents)).toHaveLength(0);
    const metadata = state.stripeSession.metadata as Record<string, string>;
    for (const changes of [{ appUserId: "bob" }, { creditGrant: "10" }]) {
      expect(
        await webhook("checkout.session.completed", {
          ...session,
          metadata: { ...metadata, ...changes },
        }),
      ).toBe(200);
    }
    expect(await db.select().from(schema.creditLedger)).toHaveLength(0);
    expect(await db.select().from(schema.billingEvents)).toMatchObject([
      { status: "failed" },
      { status: "failed" },
    ]);
  });
  it("does not reassign a payment or customer when another event conflicts with the ledger", async () => {
    const p = { ...purchase(), stripeCustomerId: "cus_alice" };
    expect(await grantPurchasedCredits(p)).toEqual({
      granted: true,
      status: "processed",
    });
    for (const change of [
      { stripeCheckoutSessionId: "cs_test_other" },
      { stripePaymentIntentId: "pi_other" },
      { credits: 3, packageId: "three" },
      { userId: "bob" },
    ]) {
      expect(
        await grantPurchasedCredits({
          ...p,
          ...change,
          stripeEventId: `evt_${randomUUID()}`,
          stripeCustomerId: "cus_other",
        }),
      ).toEqual({ granted: false, status: "failed" });
    }
    expect(await getCreditBalance("alice")).toBe(1);
    expect(await getCreditBalance("bob")).toBe(0);
    expect(await db.select().from(schema.billingCustomers)).toMatchObject([
      { userId: "alice", stripeCustomerId: "cus_alice" },
    ]);
  });
  it("serializes competing reservations, rejects another owner, and releases once", async () => {
    await grantPurchasedCredits(purchase());
    const a = await run();
    const b = await run();
    expect(await reserveCreditForRun({ userId: "bob", runId: a.id })).toBe(
      false,
    );
    const accepted = await Promise.all(
      [a, b].map((r) => reserveCreditForRun({ userId: "alice", runId: r.id })),
    );
    expect(accepted.filter(Boolean)).toHaveLength(1);
    const winner = [a, b][accepted.indexOf(true)];
    await Promise.all(
      [1, 2, 3].map(() =>
        releaseReservedCreditForRun({
          userId: "alice",
          runId: winner.id,
          reason: "cancelled",
        }),
      ),
    );
    expect(await getCreditBalance("alice")).toBe(1);
  });
  it("does not release a consumed credit or spend an expired purchase", async () => {
    await grantPurchasedCredits(purchase());
    const r = await run();
    await reserveCreditForRun({ userId: "alice", runId: r.id });
    await consumeReservedCreditForRun({ userId: "alice", runId: r.id });
    await releaseReservedCreditForRun({
      userId: "alice",
      runId: r.id,
      reason: "cancelled after execution",
    });
    expect(await getCreditBalance("alice")).toBe(0);
    await grantPurchasedCredits(purchase("bob"));
    await pool.query(
      "UPDATE credit_ledger SET expires_at = now() - interval '1 day' WHERE user_id = 'bob'",
    );
    expect(await getCreditBalance("bob")).toBe(0);
  });
  it("retries an out-of-order refund and deduplicates refund deliveries", async () => {
    const p = purchase();
    const refund = reversal(p);
    expect((await reversePurchasedCredits(refund)).processed).toBe(false);
    await grantPurchasedCredits(p);
    await Promise.all([
      reversePurchasedCredits(refund),
      reversePurchasedCredits(refund),
    ]);
    expect(await getCreditBalance("alice")).toBe(0);
  });
  it("revokes only the unspent portion of a refunded pack, including active reservations", async () => {
    expect((await checkout("three")).status).toBe(200);
    expect(await webhook("checkout.session.completed", paidSession())).toBe(
      200,
    );
    const consumed = { userId: "alice", runId: (await run()).id };
    const reserved = { userId: "alice", runId: (await run()).id };
    expect(await reserveCreditForRun(consumed)).toBe(true);
    expect(await consumeReservedCreditForRun(consumed)).toBe(true);
    expect(await reserveCreditForRun(reserved)).toBe(true);
    await grantPurchasedCredits(purchase());
    const charge = {
      id: "ch_pack",
      payment_intent: state.stripeSession.payment_intent,
    };
    expect(
      await webhook("charge.refunded", { ...charge, refunded: false }),
    ).toBe(200);
    expect(await getCreditBalance("alice")).toBe(2);
    const full = { ...charge, refunded: true };
    expect(await webhook("charge.refunded", full)).toBe(200);
    expect(await webhook("charge.refunded", full)).toBe(200);
    expect(await consumeReservedCreditForRun(reserved)).toBe(false);
    await releaseReservedCreditForRun({ ...reserved, reason: "refunded" });
    expect(await getCreditBalance("alice")).toBe(1);
    const entries = await db.select().from(schema.creditLedger);
    expect(
      entries.filter((entry) => entry.type === "adjustment"),
    ).toMatchObject([{ amount: -2 }]);
  });
  it.each([false, true])(
    "reinstates a dispute once, respecting intervening refund=%s",
    async (refunded) => {
      const p = purchase();
      await grantPurchasedCredits(p);
      const dispute = {
        id: "dp_test",
        payment_intent: p.stripePaymentIntentId,
      };
      const restore = {
        stripeEventId: "evt_reinstated",
        eventType: "charge.dispute.funds_reinstated",
        stripePaymentIntentId: p.stripePaymentIntentId,
        disputeId: dispute.id,
        livemode: false,
        apiVersion: null,
      };
      expect((await restoreDisputedCredits(restore)).processed).toBe(false);
      expect(await webhook("charge.dispute.funds_withdrawn", dispute)).toBe(
        200,
      );
      expect(await getCreditBalance("alice")).toBe(0);
      if (refunded) {
        expect(
          await webhook("charge.refunded", {
            id: "ch_test",
            payment_intent: p.stripePaymentIntentId,
            refunded: true,
          }),
        ).toBe(200);
      }
      expect(await restoreDisputedCredits(restore)).toEqual({
        processed: true,
        restoredCredits: refunded ? 0 : 1,
      });
      expect(await webhook("charge.dispute.funds_reinstated", dispute)).toBe(
        200,
      );
      expect(await getCreditBalance("alice")).toBe(refunded ? 0 : 1);
    },
  );
  it("recovers on another device only with the verified purchase email", async () => {
    state.user = null;
    expect((await checkout("three")).status).toBe(401);
    const key = randomUUID();
    const first = await checkout("intro", key);
    expect(first.status).toBe(200);
    expect(await (await checkout("intro", key)).json()).toEqual(
      await first.json(),
    );
    expect(state.createSession).toHaveBeenCalledTimes(1);
    state.stripeSession = paidSession();
    const sessionId = String(state.stripeSession.id);
    expect(
      await webhook("checkout.session.completed", state.stripeSession),
    ).toBe(200);
    expect(await getCreditBalance(`guest:${sessionId}`)).toBe(1);
    expect(await listUnclaimedPurchases(" ALICE@example.com ")).toMatchObject([
      { sessionId },
    ]);
    expect(await listUnclaimedPurchases("bob@example.com")).toEqual([]);
    // Even a valid checkout cookie cannot replace a verified matching email.
    const { token } = guestAttemptIdentity(key);
    await expect(
      claimGuestCheckout({
        sessionId,
        token,
        userId: "alice",
        userEmail: "alice@example.com",
      }),
    ).rejects.toThrow("Verify");
    await expect(
      claimGuestCheckout({
        sessionId,
        token,
        userId: "bob",
        userEmail: "bob@example.com",
        emailVerified: true,
      }),
    ).rejects.toThrow("email");
    const claim = {
      sessionId,
      userId: "alice",
      userEmail: "alice@example.com",
      emailVerified: true,
    };
    const results = await Promise.all([
      claimGuestCheckout(claim),
      claimGuestCheckout({ ...claim, token }),
    ]);
    expect(results).toEqual([
      { credits: 1, tokenMatched: false },
      { credits: 1, tokenMatched: true },
    ]);
    expect(
      await webhook(
        "checkout.session.async_payment_succeeded",
        state.stripeSession,
      ),
    ).toBe(200);
    await expect(
      claimGuestCheckout({
        sessionId,
        userId: "bob",
        userEmail: "alice@example.com",
        emailVerified: true,
      }),
    ).rejects.toThrow();
    expect(await listUnclaimedPurchases("alice@example.com")).toEqual([]);
    expect(await db.select().from(schema.billingCustomers)).toMatchObject([
      { userId: "alice", stripeCustomerId: "cus_guest" },
    ]);
    expect(await getCreditBalance("alice")).toBe(1);
    expect(await getCreditBalance("bob")).toBe(0);
    expect(await getCreditBalance(`guest:${sessionId}`)).toBe(0);
  });
  it("resumes unclaimed guest checkout but never reissues a claimed receipt or its cookie", async () => {
    state.user = null;
    const key = randomUUID();
    expect((await checkout("intro", key)).status).toBe(200);
    state.stripeSession = { ...paidSession(), url: null };
    const sessionId = String(state.stripeSession.id);
    expect(
      await webhook("checkout.session.completed", state.stripeSession),
    ).toBe(200);
    const resume = await checkout("intro", key);
    expect(await resume.json()).toMatchObject({
      url: `http://localhost:3100/checkout/complete?session_id=${sessionId}`,
    });
    expect(resume.headers.get("set-cookie")).toContain("guest_checkout_");
    await claimGuestCheckout({
      sessionId,
      userId: "alice",
      userEmail: "alice@example.com",
      emailVerified: true,
    });
    const nextBuyer = await checkout("intro", key);
    expect(nextBuyer.status).toBe(409);
    expect(await nextBuyer.json()).toMatchObject({ code: "checkout_expired" });
    expect(nextBuyer.headers.has("set-cookie")).toBe(false);
    expect((await checkout("intro")).status).toBe(200);
    expect(state.stripeSession.id).not.toBe(sessionId);
    expect(state.createSession).toHaveBeenCalledTimes(2);
  });
  it("recognizes a legacy account-claim receipt without issuing a second credit or changing its owner", async () => {
    const session = guest();
    const legacy = await grantPurchasedCredits({
      ...purchase(),
      stripeEventId: `account-claim:${session.id}`,
      eventType: "checkout.session.account_claimed",
      stripeCheckoutSessionId: session.id,
      stripePaymentIntentId: String(session.payment_intent),
      packageId: "intro",
      introductory: true,
      introductoryClaimId: null,
    });
    expect(legacy.granted).toBe(true);
    const claim = {
      sessionId: session.id,
      userId: "alice",
      userEmail: "alice@example.com",
      emailVerified: true,
    };
    await expect(
      claimGuestCheckout({ ...claim, userId: "bob" }),
    ).rejects.toThrow();
    await expect(claimGuestCheckout(claim)).resolves.toMatchObject({
      credits: 1,
    });
    expect(await webhook("checkout.session.completed", session)).toBe(200);
    expect(await listUnclaimedPurchases(claim.userEmail)).toEqual([]);
    expect(await db.select().from(schema.creditLedger)).toMatchObject([
      { userId: "alice", amount: 1, stripeCheckoutSessionId: session.id },
    ]);
  });
  it("preserves refunds before and during a guest claim", async () => {
    const session = guest();
    await recordGuestPurchase(session);
    const refund = reversal({
      ...purchase(),
      stripePaymentIntentId: String(session.payment_intent),
    });
    await Promise.all([
      reversePurchasedCredits(refund),
      claimGuestCheckout({
        sessionId: session.id,
        userId: "alice",
        userEmail: "alice@example.com",
        emailVerified: true,
      }),
    ]);
    expect(await getCreditBalance("alice")).toBe(0);
    expect(await getCreditBalance(`guest:${session.id}`)).toBe(0);
  });
  it("never reissues a refunded guest credit when claimed later", async () => {
    const session = guest();
    await recordGuestPurchase(session);
    const refunded = await reversePurchasedCredits(
      reversal({
        ...purchase(),
        stripePaymentIntentId: String(session.payment_intent),
      }),
    );
    expect(refunded.processed).toBe(true);
    await claimGuestCheckout({
      sessionId: session.id,
      userId: "alice",
      userEmail: "alice@example.com",
      emailVerified: true,
    });
    expect(await getCreditBalance("alice")).toBe(0);
  });
  it("freezes a checkout snapshot across retries", async () => {
    const a = guestAttemptIdentity("client-retry-key");
    expect(guestAttemptIdentity("client-retry-key")).toEqual(a);
    const first = await prepareGuestAttempt(a.hash, {
      mode: "payment",
      metadata: { source: "first" },
    });
    const retry = await prepareGuestAttempt(a.hash, {
      mode: "payment",
      metadata: { source: "changed" },
    });
    expect(retry.requestSnapshot).toEqual(first.requestSnapshot);
  });
  it("creates, updates, lists and deletes reusable brand profiles per owner", async () => {
    const brief = {
      subjectName: "Example",
      canonicalDomain: "www.Example.com",
      description: "A project management tool for field service teams.",
      market: "Canada",
      locale: "en-CA",
      aliases: ["Example", "EXAMPLE"],
      competitors: ["Other"],
      confirmedBudget: true,
    };
    expect((await saveProfile(post({ subjectName: "Invalid" }))).status).toBe(
      422,
    );
    const { profile } = await (await saveProfile(post(brief))).json();
    expect(profile).toMatchObject({
      userId: "alice",
      name: "Example",
      brief: {
        canonicalDomain: "example.com",
        aliases: [expect.stringMatching(/^example$/i)],
      },
    });
    const updated = await saveProfile(
      post({ ...brief, market: "United States" }),
    );
    expect(await updated.json()).toMatchObject({ profile: { id: profile.id } });
    const remove = () =>
      deleteProfile(
        new Request(`http://localhost:3100/api/profiles?id=${profile.id}`, {
          method: "DELETE",
          headers: { Origin: "http://localhost:3100" },
        }),
      );
    state.user = { id: "bob", email: "bob@example.com", emailVerified: true };
    expect(await (await listProfiles()).json()).toEqual({ profiles: [] });
    await remove();
    const other = await (await saveProfile(post(brief))).json();
    expect(other.profile.id).not.toBe(profile.id);
    state.user = {
      id: "alice",
      email: "alice@example.com",
      emailVerified: true,
    };
    const listed = await listProfiles();
    expect(listed.headers.get("cache-control")).toContain("no-store");
    expect(await listed.json()).toMatchObject({
      profiles: [
        { id: profile.id, brief: { market: "United States", locale: "en-CA" } },
      ],
    });
    expect((await remove()).status).toBe(200);
    expect(await (await listProfiles()).json()).toEqual({ profiles: [] });
    expect(await db.select().from(schema.brandProfiles)).toMatchObject([
      { id: other.profile.id, userId: "bob" },
    ]);
    state.user = null;
    expect((await listProfiles()).status).toBe(401);
    expect((await saveProfile(post(brief))).status).toBe(401);
    expect((await remove()).status).toBe(401);
  });
  it("retains opted-in summaries and deletes ordinary expired benchmarks", async () => {
    const retained = await run("alice", { retainSummary: true });
    const { action, result, source } = await reportEvidence(retained.id);
    const prior = await (
      await createShare(post(), context(retained.id))
    ).json();
    expect(prior.expiresAt).toBe(retained.retentionExpiresAt.toISOString());
    await pool.query(
      "UPDATE runs SET retention_expires_at = now() - interval '1 minute' WHERE id = $1",
      [retained.id],
    );
    await run("bob", { retentionExpiresAt: new Date(0) });
    expect(await expireRunEvidence()).toEqual({ archived: 1, deleted: 1 });
    const rows = await db.select().from(schema.runs);
    expect(rows).toHaveLength(1);
    expect(rows[0].id).toBe(retained.id);
    expect(rows[0].evidenceExpiredAt).not.toBeNull();
    expect(rows[0].summarySnapshot).toMatchObject({
      visibility: 1,
      citations: 1,
    });
    expect(await db.select().from(schema.results)).toHaveLength(0);
    expect(await db.select().from(schema.questions)).toHaveLength(25);
    expect((await openShare(prior.path)).status).toBe(404);
    const download = (format: string) =>
      exportReport(
        new Request(`http://localhost:3100/export?format=${format}`),
        context(retained.id),
      );
    const exported = await download("summary");
    expect(exported.status).toBe(200);
    expect(exported.headers.get("content-disposition")).toContain(
      "benchmark-summary.json",
    );
    expect(exported.headers.get("cache-control")).toContain("no-store");
    const summary = await exported.json();
    expect(summary.questions).toHaveLength(25);
    expect(summary.run.summarySnapshot).toEqual(rows[0].summarySnapshot);
    expect(summary.actions).toMatchObject([
      {
        id: action.id,
        action: action.action,
        evidenceResultIds: [],
        sourceUrls: [],
      },
    ]);
    for (const privateValue of [result.id, source, result.answerText]) {
      expect(JSON.stringify(summary)).not.toContain(privateValue);
    }
    for (const format of ["csv", "pdf"])
      expect((await download(format)).status).toBe(410);
    const fresh = await (
      await createShare(post(), context(retained.id))
    ).json();
    const shared = await openShare(fresh.path);
    expect(shared.status).toBe(200);
    expect(await shared.text()).toContain("100%");
    state.user = { id: "bob", email: "bob@example.com", emailVerified: true };
    expect((await download("summary")).status).toBe(404);
    state.user = null;
    expect((await download("summary")).status).toBe(401);
  });
  it("sends only finished reports to the account that owns the run", async () => {
    await pool.query("CREATE SCHEMA IF NOT EXISTS neon_auth");
    await pool.query(
      'CREATE TABLE IF NOT EXISTS neon_auth."user" (id uuid PRIMARY KEY, email text)',
    );
    const owner = randomUUID();
    const email = "benchmark-owner@example.com";
    await pool.query(
      'INSERT INTO neon_auth."user" (id, email) VALUES ($1, $2), ($3, $4)',
      [owner, email, randomUUID(), "other@example.com"],
    );
    vi.stubEnv("RESEND_API_KEY", "test_resend");
    vi.stubEnv("RUN_NOTIFICATION_FROM_EMAIL", "reports@example.com");
    const deliver = vi.fn<typeof fetch>().mockImplementation(async () =>
      Response.json({ id: "notification-1" }),
    );
    vi.stubGlobal("fetch", deliver);
    await notifyRunOwner((await run(owner, { status: "querying" })).id);
    await notifyRunOwner((await run("legacy-user", { status: "complete" })).id);
    await notifyRunOwner(randomUUID());
    expect(deliver).not.toHaveBeenCalled();

    for (const status of ["complete", "partial", "failed", "cancelled"] as const) {
      const report = await run(owner, { status });
      expect(await notifyRunOwner(report.id)).toEqual({
        sent: true, messageId: "notification-1",
      });
      const [, request] = deliver.mock.calls.at(-1)!;
      expect(request?.headers).toMatchObject({
        "Idempotency-Key": "run-finished-" + report.id + "-" + status,
      });
      const message = JSON.parse(String(request?.body));
      expect(message.to).toEqual([email]);
      expect(message.text).toContain("/runs/" + report.id);
    }
    expect(deliver).toHaveBeenCalledTimes(4);
  });

  it("sends a single evidence reminder to the matching UUID owner only when email is configured", async () => {
    await pool.query("CREATE SCHEMA IF NOT EXISTS neon_auth");
    await pool.query(
      'CREATE TABLE IF NOT EXISTS neon_auth."user" (id uuid PRIMARY KEY, email text)',
    );
    const userId = randomUUID();
    const email = "report-owner@example.com";
    await pool.query(
      'INSERT INTO neon_auth."user" (id, email) VALUES ($1, $2), ($3, $4)',
      [userId, email, randomUUID(), "other@example.com"],
    );
    const due = await run(userId, { status: "partial" });
    await run(userId, { status: "failed" });
    await run(userId, { retentionExpiresAt: new Date(0) });
    await run(userId, {
      retentionExpiresAt: new Date(Date.now() + 4 * 86400000),
    });
    // Legacy text identifiers must not cause a UUID cast error in the join.
    await run("legacy-account");
    const deliver = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json({ id: "email_1" }));
    vi.stubGlobal("fetch", deliver);
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("RUN_NOTIFICATION_FROM_EMAIL", "");
    expect(await sendEvidenceExpiryReminders()).toBe(0);
    vi.stubEnv("RESEND_API_KEY", "test_resend");
    expect(await sendEvidenceExpiryReminders()).toBe(0);
    expect(deliver).not.toHaveBeenCalled();

    vi.stubEnv("RUN_NOTIFICATION_FROM_EMAIL", "reports@example.com");
    expect(await sendEvidenceExpiryReminders()).toBe(1);
    expect(await sendEvidenceExpiryReminders()).toBe(0);
    expect(deliver).toHaveBeenCalledTimes(1);
    const [endpoint, init] = deliver.mock.calls[0];
    expect(endpoint).toBe("https://api.resend.com/emails");
    expect(init).toMatchObject({
      method: "POST",
      headers: {
        Authorization: "Bearer test_resend",
        "Idempotency-Key": `evidence-expiry-${due.id}`,
      },
    });
    const message = JSON.parse(String(init?.body));
    expect(message).toMatchObject({ from: "reports@example.com", to: [email] });
    expect(message.text).toContain(`http://localhost:3100/runs/${due.id}`);
    expect(message.text).toContain(
      due.retentionExpiresAt.toISOString().slice(0, 10),
    );
    const rows = await db.select().from(schema.runs);
    expect(rows.filter((row) => row.expiryReminderSentAt)).toMatchObject([
      { id: due.id },
    ]);
  });
  it("keeps promotions off until a code is configured", async () => {
    vi.stubEnv("PROMO_CODE", "");
    for (const code of ["", "anything", "undefined"]) {
      expect(await redeemPromoCode({ userId: "alice", code })).toBe("invalid");
    }
    expect(await getCreditBalance("alice")).toBe(0);
  });
  it("grants promo credits once per account and stops at the redemption limit", async () => {
    vi.stubEnv("PROMO_CODE", "Launch-Week_%");
    vi.stubEnv("PROMO_MAX_REDEMPTIONS", "3");
    const redeem = (userId: string) =>
      redeemPromoCode({ userId, code: " launch-week_% " });

    expect(await redeem("alice")).toBe("redeemed");
    expect(await redeem("alice")).toBe("already_redeemed");
    expect(await getCreditBalance("alice")).toBe(2);

    // Ten accounts race for the two grants that are left.
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, index) => redeem(`racer-${index}`)),
    );
    expect(results.filter((result) => result === "redeemed")).toHaveLength(2);
    expect(results.filter((result) => result === "fully_claimed")).toHaveLength(8);
    expect(await redeem("alice")).toBe("already_redeemed");

    // A different code has its own count.
    vi.stubEnv("PROMO_CODE", "second-code");
    expect(
      await redeemPromoCode({ userId: "latecomer", code: "second-code" }),
    ).toBe("redeemed");
  });
  it("redeems promo codes only for verified accounts and limits guesses", async () => {
    vi.stubEnv("PROMO_CODE", "launch-week");
    const submit = (code: string) => redeemPromo(post({ code }));

    state.user = { id: "mallory", email: "m@example.com", emailVerified: false };
    expect((await submit("launch-week")).status).toBe(403);
    expect(await getCreditBalance("mallory")).toBe(0);

    state.user = { id: "alice", email: "alice@example.com", emailVerified: true };
    const redeemed = await submit("launch-week");
    expect(redeemed.status).toBe(200);
    expect(await redeemed.json()).toEqual({ creditsGranted: 2, balance: 2 });
    expect((await submit("launch-week")).status).toBe(409);

    state.user = { id: "guesser", email: "g@example.com", emailVerified: true };
    for (let attempt = 0; attempt < 10; attempt++) {
      expect((await submit(`guess-${attempt}`)).status).toBe(400);
    }
    expect((await submit("launch-week")).status).toBe(429);
    expect(await getCreditBalance("guesser")).toBe(0);
  });
  it("enforces rate and global scan budgets under concurrency", async () => {
    const accepted = await Promise.all(
      Array.from({ length: 12 }, () => takeRequestBudget("test", 3, 60)),
    );
    expect(accepted.filter(Boolean)).toHaveLength(3);
    const leases = await Promise.all(
      Array.from({ length: 12 }, (_, i) =>
        acquireReadinessLease(`example${i}.com`),
      ),
    );
    expect(leases.filter(Boolean)).toHaveLength(8);
  });
  it("reads the operator aggregates against the migrated schema", async () => {
    await run();
    const snapshot = await getOperationsSnapshot();
    expect(snapshot.runs[0].count).toBe(1);
    expect(snapshot.billing.unclaimed).toBe(0);
  });
  it("requires ownership and all 25 frozen questions for approval", async () => {
    const r = await run("alice", {
      reviewQuestions: true,
      status: "generating",
    });
    expect(
      (await updateWorkspace(post({ approveQuestions: true }), context(r.id)))
        .status,
    ).toBe(409);
    await frozenQuestions(r.id);
    state.user = { id: "bob", email: "bob@example.com", emailVerified: true };
    expect(
      (await updateWorkspace(post({ approveQuestions: true }), context(r.id)))
        .status,
    ).toBe(404);
    state.user.id = "alice";
    expect(
      (await updateWorkspace(post({ approveQuestions: true }), context(r.id)))
        .status,
    ).toBe(200);
    expect(
      (await db.select().from(schema.runs))[0].questionsApprovedAt,
    ).not.toBeNull();
    expect(
      (await updateWorkspace(post({ approveQuestions: true }), context(r.id)))
        .status,
    ).toBe(409);
    state.user = null;
    expect(
      (await getWorkspace(new Request("http://localhost:3100"), context(r.id)))
        .status,
    ).toBe(401);
  });
  it("rejects approval when the frozen questions are 31 minutes old", async () => {
    const r = await run("alice", {
      reviewQuestions: true,
      status: "generating",
    });
    await frozenQuestions(r.id);
    await pool.query(
      "UPDATE questions SET created_at = now() - interval '31 minutes' WHERE run_id = $1",
      [r.id],
    );
    expect(
      (await updateWorkspace(post({ approveQuestions: true }), context(r.id)))
        .status,
    ).toBe(409);
    expect(
      (await db.select().from(schema.runs))[0].questionsApprovedAt,
    ).toBeNull();
  });
  it("edits the owner’s workspace and rejects foreign actions or accounts", async () => {
    const r = await run();
    const { action } = await reportEvidence(r.id);
    const other = await reportEvidence((await run("bob")).id);
    const read = () =>
      getWorkspace(new Request("http://localhost:3100"), context(r.id));
    const save = (body: unknown) => updateWorkspace(post(body), context(r.id));
    const initial = await read();
    expect(initial.headers.get("cache-control")).toContain("no-store");
    expect(await initial.json()).toMatchObject({
      workspace: { actions: {}, brandName: "", reportNote: "" },
      actions: [{ id: action.id, title: action.title, action: action.action }],
    });
    const progress = {
      owner: "Sally",
      notes: "Draft ready",
      status: "doing",
      implementedAt: "",
    };
    const draft = {
      brandName: "Agency",
      reportNote: "Initial report",
      actions: { [action.id]: progress },
    };
    expect((await save(draft)).status).toBe(200);
    expect(await (await read()).json()).toMatchObject({ workspace: draft });
    const revised = {
      ...draft,
      reportNote: "Follow-up",
      actions: {
        [action.id]: {
          ...progress,
          status: "done",
          implementedAt: "2026-10-20",
        },
      },
    };
    expect((await save(revised)).status).toBe(200);
    expect(
      (await save({ ...draft, actions: { [other.action.id]: progress } }))
        .status,
    ).toBe(422);
    state.user = { id: "bob", email: "bob@example.com", emailVerified: true };
    expect((await read()).status).toBe(404);
    expect((await save(draft)).status).toBe(404);
    state.user = null;
    expect((await save(draft)).status).toBe(401);
    expect(await db.select().from(schema.runWorkspaces)).toMatchObject([
      { ...revised, runId: r.id },
    ]);
  });
  it("shares only escaped client-facing details and permits only the owner to rotate or revoke links", async () => {
    const r = await run("alice", { subjectName: "<script>unsafe</script>" });
    const { action, result, source } = await reportEvidence(r.id);
    const progress = {
      owner: "Private owner",
      notes: "Private notes",
      status: "todo",
      implementedAt: "",
    };
    const saved = await updateWorkspace(
      post({
        brandName: "Agency & Team",
        reportNote: "Client note <script>unsafe</script>",
        actions: { [action.id]: progress },
      }),
      context(r.id),
    );
    expect(saved.status).toBe(200);
    const first = await createShare(post(), context(r.id));
    expect(first.status).toBe(200);
    const previous = await first.json();
    const { path } = await (await createShare(post(), context(r.id))).json();
    expect((await openShare(previous.path)).status).toBe(404);
    state.user = { id: "bob", email: "bob@example.com", emailVerified: true };
    expect((await createShare(post(), context(r.id))).status).toBe(404);
    expect((await revokeShare(post(), context(r.id))).status).toBe(404);
    state.user = null;
    const shared = await openShare(path);
    expect(shared.status).toBe(200);
    const html = await shared.text();
    expect(html).toContain("Agency &amp; Team");
    expect(html).toContain("Client note &lt;script&gt;");
    expect(html).toContain(action.title);
    expect(html).toContain(action.action);
    for (const hidden of [
      "<script>",
      progress.owner,
      progress.notes,
      action.rationale,
      result.answerText,
      source,
      result.id,
      "Question 0?",
      "alice@example.com",
    ]) {
      expect(html).not.toContain(hidden);
    }
    expect(shared.headers.get("cache-control")).toContain("no-store");
    expect(shared.headers.get("x-robots-tag")).toContain("noindex");
    state.user = {
      id: "alice",
      email: "alice@example.com",
      emailVerified: true,
    };
    expect((await revokeShare(post(), context(r.id))).status).toBe(200);
    expect((await openShare(path)).status).toBe(404);
  });
  it("keeps active leases and fresh readiness scans while clearing expired rows", async () => {
    const future = new Date(Date.now() + 600_000);
    const past = new Date(Date.now() - 1_000);
    await db.insert(schema.readinessCache).values([
      { domain: "fresh.example", expiresAt: future },
      { domain: "busy.example", expiresAt: past, leaseUntil: future },
      { domain: "stale.example", expiresAt: past, leaseUntil: past },
      { domain: "expired.example", expiresAt: past },
    ]);
    await expireRunEvidence();
    const scans = await db.select().from(schema.readinessCache);
    expect(scans.map(({ domain }) => domain).sort()).toEqual([
      "busy.example",
      "fresh.example",
    ]);
  });
  it("queries real totals across pages and escapes wildcard searches", async () => {
    for (let index = 0; index < 21; index++) await run();
    await run("bob");
    const page = await getRunLibrary("alice", "", 2);
    expect(page.total).toBe(21);
    expect(page.items).toHaveLength(1);
    expect((await getRunLibrary("alice", "%")).matching).toBe(0);
  });
});
