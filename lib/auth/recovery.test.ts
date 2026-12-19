import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, budget, claim, cookieValues, redirect } = vi.hoisted(() => ({
  auth: {
    requestPasswordReset: vi.fn(),
    resetPassword: vi.fn(),
    getSession: vi.fn(),
    sendVerificationEmail: vi.fn(),
  },
  budget: vi.fn(),
  claim: vi.fn(),
  cookieValues: new Map<string, string>(),
  redirect: vi.fn((path: string) => {
    throw new Error(`Redirect to ${path}`);
  }),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({
    getAll: () =>
      Array.from(cookieValues, ([name, value]) => ({ name, value })),
    get: (name: string) => ({ value: cookieValues.get(name) }),
    delete: (name: string) => cookieValues.delete(name),
  }),
}));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/auth/server", () => ({ auth }));
vi.mock("@/lib/environment", () => ({
  applicationOrigin: () => "https://preview.example.test",
}));
vi.mock("@/lib/request-budget", () => ({
  requestClientKey: () => "test-client",
  takeRequestBudget: budget,
}));
vi.mock("@/lib/billing/guest-attempt", () => ({
  guestSessionCookie: (id: string) => `guest_${id}`,
}));
vi.mock("@/lib/billing/guest-checkout", () => ({
  GUEST_CHECKOUT_COOKIE: "legacy_guest_token",
  GuestPurchaseReviewError: class extends Error {},
  claimGuestCheckout: claim,
}));

import {
  requestPasswordRecovery,
  resetAccountPassword,
  sendAccountVerification,
} from "@/app/auth/recovery-actions";
import { GuestPurchaseReviewError } from "@/lib/billing/guest-checkout";
import { recoverPurchase } from "@/app/billing/recover/actions";

function form(fields: Record<string, string>) {
  const body = new FormData();
  for (const [key, value] of Object.entries(fields)) body.set(key, value);
  return body;
}

const user = {
  id: "test-user",
  email: "buyer@example.test",
  emailVerified: true,
};
const receipt = { sessionId: "cs_test_receipt" };

beforeEach(() => {
  vi.resetAllMocks();
  cookieValues.clear();
  cookieValues.set("__Secure-neon-auth.session_token", "session");
  budget.mockResolvedValue(true);
  auth.getSession.mockResolvedValue({ data: { user } });
});

describe("password recovery", () => {
  it("normalizes the email and gives the same response for unknown accounts", async () => {
    const body = form({ email: " Buyer@Example.test " });
    auth.requestPasswordReset.mockResolvedValueOnce({ error: null });
    const success = await requestPasswordRecovery({}, body);
    expect(success.message).toBeTruthy();
    expect(budget).toHaveBeenCalledWith("password-reset:test-client", 5, 900);
    expect(auth.requestPasswordReset).toHaveBeenCalledWith({
      email: user.email,
      redirectTo: "https://preview.example.test/auth/reset-password",
    });
    auth.requestPasswordReset.mockResolvedValueOnce({ error: { status: 404 } });
    expect(await requestPasswordRecovery({}, body)).toEqual(success);
  });

  it("preserves the purchase recovery destination without forwarding checkout identifiers", async () => {
    auth.requestPasswordReset.mockResolvedValue({ error: null });
    await requestPasswordRecovery(
      {},
      form({
        email: user.email,
        recover: "1",
        checkout_session: "cs_test_receipt",
        next: "https://unrelated.example.test",
      }),
    );
    expect(auth.requestPasswordReset).toHaveBeenCalledWith({
      email: user.email,
      redirectTo: "https://preview.example.test/auth/reset-password?recover=1",
    });
  });

  it("stops invalid requests and handles unavailable rate limits without sending mail", async () => {
    expect(
      (await requestPasswordRecovery({}, form({ email: "bad" }))).error,
    ).toBeTruthy();
    expect(budget).not.toHaveBeenCalled();
    const body = form({ email: user.email });
    budget.mockResolvedValueOnce(false);
    expect((await requestPasswordRecovery({}, body)).error).toMatch(/wait/i);
    budget.mockRejectedValueOnce(new Error("unavailable database"));
    expect((await requestPasswordRecovery({}, body)).error).toMatch(
      /temporarily unavailable/i,
    );
    expect(auth.requestPasswordReset).not.toHaveBeenCalled();
  });

  it("checks the token and both password fields before resetting", async () => {
    const password = "example-password";
    const fields = { password, confirm: password, token: "test-token" };
    for (const bad of [
      { ...fields, token: "" },
      { ...fields, token: "a".repeat(2049) },
      { ...fields, confirm: "mismatch" },
      { ...fields, password: "short", confirm: "short" },
    ]) {
      expect((await resetAccountPassword({}, form(bad))).error).toBeTruthy();
    }
    expect(auth.resetPassword).not.toHaveBeenCalled();
    auth.resetPassword.mockResolvedValueOnce({ error: null });
    expect((await resetAccountPassword({}, form(fields))).complete).toBe(true);
    expect(auth.resetPassword).toHaveBeenCalledWith({
      token: fields.token,
      newPassword: password,
    });
  });

  it("distinguishes expired links from service outages", async () => {
    const body = form({
      token: "test",
      password: "new-password",
      confirm: "new-password",
    });
    auth.resetPassword.mockResolvedValueOnce({ error: { status: 400 } });
    expect((await resetAccountPassword({}, body)).error).toMatch(/expired/i);
    auth.resetPassword.mockResolvedValueOnce({ error: { status: 503 } });
    expect((await resetAccountPassword({}, body)).error).toMatch(
      /temporarily unavailable/i,
    );
  });
});

describe("purchase recovery", () => {
  it("requires a signed-in verified account even with a known checkout ID", async () => {
    cookieValues.clear();
    expect((await recoverPurchase({}, form(receipt))).error).toMatch(
      /sign in/i,
    );
    expect(auth.getSession).not.toHaveBeenCalled();
    cookieValues.set("__Secure-neon-auth.session_token", "session");
    auth.getSession.mockResolvedValueOnce({
      data: { user: { ...user, emailVerified: false } },
    });
    expect((await recoverPurchase({}, form(receipt))).error).toMatch(/verify/i);
    expect(claim).not.toHaveBeenCalled();
  });

  it("sends verification only to the unverified session email and returns to recovery", async () => {
    auth.sendVerificationEmail.mockResolvedValue({ error: null });
    auth.getSession.mockResolvedValueOnce({
      data: { user: { ...user, emailVerified: false } },
    });
    expect((await sendAccountVerification()).message).toMatch(
      /check your email/i,
    );
    expect(auth.getSession).toHaveBeenCalledWith({
      query: { disableCookieCache: "true" },
    });
    expect(budget).toHaveBeenCalledWith("verify:test-user", 3, 900);
    expect(auth.sendVerificationEmail).toHaveBeenCalledWith({
      email: user.email,
      callbackURL: "https://preview.example.test/billing/recover",
    });
    await sendAccountVerification();
    expect(auth.sendVerificationEmail).toHaveBeenCalledTimes(1);
  });

  it("claims for the signed-in user and clears only the matching checkout cookie", async () => {
    cookieValues.set("guest_cs_test_receipt", "scoped");
    cookieValues.set("legacy_guest_token", "different-purchase");
    claim.mockResolvedValueOnce({ tokenMatched: true });
    const body = form({
      ...receipt,
      userId: "other",
      userEmail: "other@example.test",
    });
    await expect(recoverPurchase({}, body)).rejects.toThrow(
      "Redirect to /dashboard?purchase=recovered",
    );
    expect(claim).toHaveBeenCalledWith({
      ...receipt,
      userId: user.id,
      userEmail: user.email,
      emailVerified: true,
      token: "scoped",
    });
    expect(cookieValues.has("guest_cs_test_receipt")).toBe(false);
    expect(cookieValues.get("legacy_guest_token")).toBe("different-purchase");
  });

  it.each([true, false])(
    "clears a legacy token only when matched (%s)",
    async (tokenMatched) => {
      cookieValues.set("legacy_guest_token", "legacy");
      claim.mockResolvedValueOnce({ tokenMatched });
      await expect(recoverPurchase({}, form(receipt))).rejects.toThrow(
        "Redirect to /dashboard",
      );
      expect(claim).toHaveBeenCalledWith(
        expect.objectContaining({ token: "legacy" }),
      );
      expect(cookieValues.has("legacy_guest_token")).toBe(!tokenMatched);
    },
  );

  it("directs introductory purchase conflicts to support without disclosing internal errors", async () => {
    claim.mockRejectedValueOnce(
      new GuestPurchaseReviewError("internal reason"),
    );
    const result = await recoverPurchase({}, form(receipt));
    expect(result.error).toMatch(/contact support/i);
    expect(result.error).not.toContain("internal reason");
  });

  it("preserves the cookie after a failed claim and keeps internal errors private", async () => {
    cookieValues.set("guest_cs_test_receipt", "scoped");
    claim.mockRejectedValueOnce(new Error("internal database details"));
    const result = await recoverPurchase({}, form(receipt));
    expect(result.error).toBeTruthy();
    expect(result.error).not.toContain("internal database details");
    expect(cookieValues.get("guest_cs_test_receipt")).toBe("scoped");
    expect(redirect).not.toHaveBeenCalled();
  });
});
