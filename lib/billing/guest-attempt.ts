import { environmentValue } from "@/lib/environment";
import "server-only";
import { createHash, createHmac } from "node:crypto";
import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { getDb } from "@/lib/db";
import { guestCheckoutAttempts } from "@/lib/db/schema";

export function guestAttemptIdentity(requestKey: string) {
  const secret = environmentValue("NEON_AUTH_COOKIE_SECRET");
  if (!secret || secret.length < 32)
    throw new Error("Checkout signing key is unavailable");
  const token = createHmac("sha256", secret)
    .update(`guest-checkout-v1:${requestKey}`)
    .digest("base64url");
  return { token, hash: createHash("sha256").update(token).digest("hex") };
}
export function guestSessionCookie(sessionId: string) {
  return `guest_checkout_${createHash("sha256").update(sessionId).digest("hex").slice(0, 24)}`;
}
export async function prepareGuestAttempt(
  id: string,
  snapshot: Stripe.Checkout.SessionCreateParams,
) {
  const db = getDb();
  await db
    .insert(guestCheckoutAttempts)
    .values({ id, requestSnapshot: snapshot })
    .onConflictDoNothing();
  const [attempt] = await db
    .select()
    .from(guestCheckoutAttempts)
    .where(eq(guestCheckoutAttempts.id, id));
  if (!attempt) throw new Error("Checkout attempt could not be saved");
  return attempt;
}
export async function saveGuestSession(
  id: string,
  session: Stripe.Checkout.Session,
) {
  await getDb()
    .update(guestCheckoutAttempts)
    .set({ sessionId: session.id, checkoutUrl: session.url })
    .where(eq(guestCheckoutAttempts.id, id));
}
