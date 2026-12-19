"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { guestSessionCookie } from "@/lib/billing/guest-attempt";
import {
  GUEST_CHECKOUT_COOKIE,
  GuestPurchaseReviewError,
  claimGuestCheckout,
} from "@/lib/billing/guest-checkout";

import { getRecoveryUser } from "./session";

export async function recoverPurchase(_: { error?: string }, form: FormData) {
  const sessionId = form.get("sessionId");
  if (
    typeof sessionId !== "string" ||
    sessionId.length > 255 ||
    !/^cs_[A-Za-z0-9_]+$/.test(sessionId)
  ) {
    return {
      error:
        "This checkout link is invalid. Try recovering your purchase again.",
    };
  }

  try {
    const user = await getRecoveryUser();
    if (!user) return { error: "Sign in to recover a purchase." };
    if (!user.emailVerified) {
      return {
        error: "Verify your account email before claiming this purchase.",
      };
    }

    const store = await cookies();
    const cookieName = guestSessionCookie(sessionId);
    const scopedToken = store.get(cookieName)?.value;
    const legacyToken = store.get(GUEST_CHECKOUT_COOKIE)?.value;
    const token = scopedToken ?? legacyToken;
    const { tokenMatched } = await claimGuestCheckout({
      sessionId,
      token,
      userId: user.id,
      userEmail: user.email,
      emailVerified: user.emailVerified,
    });

    if (scopedToken) store.delete(cookieName);
    // A legacy cookie can belong to a different pending purchase.
    if (legacyToken && legacyToken === token && tokenMatched) {
      store.delete(GUEST_CHECKOUT_COOKIE);
    }
  } catch (error) {
    if (error instanceof GuestPurchaseReviewError) {
      return {
        error:
          "This account has already purchased credits. Contact support with your receipt to review this introductory purchase.",
      };
    }
    return {
      error:
        "We couldn’t add this purchase. Check that you signed in with your payment email and try again.",
    };
  }
  redirect("/dashboard?purchase=recovered");
}
