"use server";

import { headers } from "next/headers";
import { z } from "zod";

import { getRecoveryUser } from "@/app/billing/recover/session";
import { isTransientAuthFailure } from "@/lib/auth/errors";
import { auth } from "@/lib/auth/server";
import { applicationOrigin } from "@/lib/environment";
import { requestClientKey, takeRequestBudget } from "@/lib/request-budget";

export type RecoveryState = {
  error?: string;
  message?: string;
  complete?: boolean;
};

const email = z.string().trim().email().max(254).toLowerCase();
const unavailable =
  "Password recovery is temporarily unavailable. Please try again.";
const invalidToken =
  "This reset link is invalid or expired. Request a new one.";

function callback(path: string) {
  return new URL(path, applicationOrigin()).href;
}

export async function requestPasswordRecovery(
  _: RecoveryState,
  form: FormData,
): Promise<RecoveryState> {
  const parsed = email.safeParse(form.get("email"));
  if (!parsed.success) return { error: "Enter a valid email address." };

  try {
    const client = requestClientKey(await headers());
    if (!(await takeRequestBudget(`password-reset:${client}`, 5, 900))) {
      return {
        error: "Please wait 15 minutes before requesting another reset.",
      };
    }
    const { error } = await auth.requestPasswordReset({
      email: parsed.data,
      redirectTo: callback(
        form.get("recover") === "1"
          ? "/auth/reset-password?recover=1"
          : "/auth/reset-password",
      ),
    });
    if (error && isTransientAuthFailure(error)) return { error: unavailable };
  } catch {
    return { error: unavailable };
  }

  // Use the same response whether or not the address has an account.
  return {
    message:
      "If this address has an account, a password reset link will arrive shortly. Check your spam folder too.",
  };
}

export async function resetAccountPassword(
  _: RecoveryState,
  form: FormData,
): Promise<RecoveryState> {
  const token = z.string().trim().min(1).max(2048).safeParse(form.get("token"));
  if (!token.success) return { error: invalidToken };

  const password = z.string().min(8).max(128).safeParse(form.get("password"));
  if (!password.success || password.data !== form.get("confirm")) {
    return {
      error: "Use 8–128 characters and enter the same password in both fields.",
    };
  }

  try {
    const { error } = await auth.resetPassword({
      token: token.data,
      newPassword: password.data,
    });
    if (error) {
      return {
        error: isTransientAuthFailure(error) ? unavailable : invalidToken,
      };
    }
    return {
      complete: true,
      message: "Password updated. You can now sign in.",
    };
  } catch {
    return { error: unavailable };
  }
}

export async function sendAccountVerification(): Promise<RecoveryState> {
  try {
    const user = await getRecoveryUser();
    if (!user) return { error: "Sign in first." };
    if (user.emailVerified) {
      return {
        message: "Your email is verified. Continue to recover your purchase.",
      };
    }
    if (!(await takeRequestBudget(`verify:${user.id}`, 3, 900))) {
      return {
        error:
          "Please wait 15 minutes before requesting another verification email.",
      };
    }
    const { error } = await auth.sendVerificationEmail({
      email: user.email,
      callbackURL: callback("/billing/recover"),
    });
    return error
      ? { error: "Verification email could not be sent. Please try again." }
      : {
          message:
            "Check your email and follow the link to verify this account.",
        };
  } catch {
    return { error: "Verification is temporarily unavailable." };
  }
}
