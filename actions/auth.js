"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { AppError } from "@/lib/errors";
import { setFlash } from "@/lib/flash-server";
import { createSession, destroySession } from "@/lib/auth/session";
import { homeForRole } from "@/lib/roles";
import {
  rateLimit,
  rateLimitMessage,
  resetRateLimit,
} from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { formObject, zodFieldErrors } from "@/lib/validation";
import {
  forgotPasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from "@/lib/validators/auth";
import {
  requestPasswordReset,
  resetPassword,
  signIn,
  signUpCustomer,
} from "@/services/auth-service";

function failure(message, fieldErrors = {}, values = null) {
  return { ok: false, message, fieldErrors, values };
}

export async function signupAction(previousState, formData) {
  const ip = await clientIp();
  const limit = rateLimit(`signup:${ip}`, {
    limit: 10,
    windowMs: 60 * 60 * 1000,
  });

  if (!limit.allowed) {
    return failure(rateLimitMessage(limit));
  }

  const values = formObject(formData);
  const preserve = {
    name: values.name,
    email: values.email,
    phone: values.phone,
  };
  const parsed = signupSchema.safeParse(values);

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
      preserve,
    );
  }

  let user;

  try {
    user = await signUpCustomer(parsed.data);
  } catch (error) {
    if (error instanceof AppError) {
      return failure(
        error.message,
        error.code === "email_taken" ? { email: error.message } : {},
        preserve,
      );
    }
    console.error("Signup failed", error);
    return failure("Something went wrong. Please try again.");
  }

  await createSession(user);
  revalidatePath("/", "layout");
  await setFlash({
    tone: "success",
    message: "Account created. Welcome to Handoff.",
  });
  redirect(homeForRole(user.role));
}

export async function loginAction(previousState, formData) {
  const values = formObject(formData);
  const email = String(values.email || "").trim().toLowerCase();
  const ip = await clientIp();
  const ipLimit = rateLimit(`login-ip:${ip}`, {
    limit: 30,
    windowMs: 15 * 60 * 1000,
  });

  if (!ipLimit.allowed) {
    return failure(rateLimitMessage(ipLimit));
  }

  const key = `login:${ip}:${email}`;
  const limit = rateLimit(key, { limit: 8, windowMs: 15 * 60 * 1000 });

  if (!limit.allowed) {
    return failure(rateLimitMessage(limit));
  }

  const parsed = loginSchema.safeParse(values);

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  let user;

  try {
    user = await signIn(parsed.data);
  } catch (error) {
    if (error instanceof AppError) {
      return failure(error.message);
    }
    console.error("Login failed", error);
    return failure("Something went wrong. Please try again.");
  }

  resetRateLimit(key);
  await createSession(user);
  revalidatePath("/", "layout");
  await setFlash({
    tone: "success",
    message: `Welcome back, ${user.name.split(" ")[0]}.`,
  });
  redirect(safeRedirectPath(values.next, homeForRole(user.role)));
}

export async function forgotPasswordAction(previousState, formData) {
  const values = formObject(formData);
  const email = String(values.email || "").trim().toLowerCase();
  const ip = await clientIp();
  const ipLimit = rateLimit(`forgot-ip:${ip}`, {
    limit: 15,
    windowMs: 15 * 60 * 1000,
  });

  if (!ipLimit.allowed) {
    return failure(rateLimitMessage(ipLimit));
  }

  const limit = rateLimit(`forgot:${ip}:${email}`, {
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });

  if (!limit.allowed) {
    return failure(rateLimitMessage(limit));
  }

  const parsed = forgotPasswordSchema.safeParse(values);

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  try {
    const result = await requestPasswordReset(parsed.data.email);
    return {
      ok: true,
      tone: "info",
      message:
        "If an account exists for that email, we've sent password reset instructions.",
      devResetUrl: result.devResetUrl,
    };
  } catch (error) {
    console.error("Password reset request failed", error);
    return failure("Something went wrong. Please try again.");
  }
}

export async function resetPasswordAction(previousState, formData) {
  const ip = await clientIp();
  const limit = rateLimit(`reset:${ip}`, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });

  if (!limit.allowed) {
    return failure(rateLimitMessage(limit));
  }

  const parsed = resetPasswordSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  try {
    await resetPassword(parsed.data);
  } catch (error) {
    if (error instanceof AppError) {
      return failure(error.message);
    }
    console.error("Password reset failed", error);
    return failure("Something went wrong. Please try again.");
  }

  await setFlash({
    tone: "success",
    message: "Password updated. Sign in with your new password.",
  });
  redirect("/login");
}

export async function logoutAction() {
  await destroySession();
  revalidatePath("/", "layout");
  await setFlash({
    tone: "info",
    message: "You have been signed out.",
  });
  redirect("/");
}
