import { NextResponse } from "next/server";
import { appUrl } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { FLASH_COOKIE, encodeFlash, flashCookieOptions } from "@/lib/flash";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession,
} from "@/lib/auth/session-token";
import { homeForRole } from "@/lib/roles";
import { signInWithGoogle } from "@/services/auth-service";

const STATE_COOKIE = "handoff_oauth_state";

const FAILURE_MESSAGES = {
  google_denied: "Google sign-in was cancelled.",
  google_failed: "Google sign-in failed. Please try again.",
  google_unavailable:
    "Google sign-in is not configured yet. Use your email and password.",
  google_unverified: "Your Google email is not verified.",
  google_conflict:
    "This email is registered with another service. Use a different Google account or contact support.",
  account_inactive: "This account is not active. Please contact support.",
};

function failure(code) {
  const response = NextResponse.redirect(new URL("/login", appUrl()));

  response.cookies.set(
    FLASH_COOKIE,
    encodeFlash({
      tone: "error",
      message: FAILURE_MESSAGES[code] || FAILURE_MESSAGES.google_failed,
    }),
    flashCookieOptions(),
  );
  response.cookies.delete(STATE_COOKIE);

  return response;
}

export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const storedState = request.cookies.get(STATE_COOKIE)?.value;

  if (url.searchParams.get("error")) {
    return failure("google_denied");
  }

  if (!code || !state || !storedState || state !== storedState) {
    return failure("google_failed");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return failure("google_unavailable");
  }

  let profile;

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl()}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });

    if (!tokenResponse.ok) {
      return failure("google_failed");
    }

    const tokens = await tokenResponse.json();

    if (!tokens.access_token) {
      return failure("google_failed");
    }

    const profileResponse = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
        cache: "no-store",
      },
    );

    if (!profileResponse.ok) {
      return failure("google_failed");
    }

    profile = await profileResponse.json();
  } catch (error) {
    console.error("Google OAuth exchange failed", error);
    return failure("google_failed");
  }

  if (!profile.email || !profile.sub) {
    return failure("google_failed");
  }

  let user;

  try {
    user = await signInWithGoogle({
      googleId: profile.sub,
      email: profile.email.toLowerCase(),
      name: profile.name,
      picture: profile.picture,
      emailVerified: profile.email_verified === true,
    });
  } catch (error) {
    if (error instanceof AppError) {
      if (error.code === "account_inactive") {
        return failure("account_inactive");
      }
      if (error.code === "google_unverified") {
        return failure("google_unverified");
      }
      if (error.code === "google_conflict") {
        return failure("google_conflict");
      }
      return failure("google_failed");
    }
    console.error("Google sign-in failed", error);
    return failure("google_failed");
  }

  const token = await signSession({
    userId: user._id.toString(),
    role: user.role,
    sessionVersion: user.sessionVersion ?? 0,
  });

  const response = NextResponse.redirect(
    new URL(homeForRole(user.role), appUrl()),
  );
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  response.cookies.set(
    FLASH_COOKIE,
    encodeFlash({
      tone: "success",
      message: `Welcome back, ${user.name.split(" ")[0]}.`,
    }),
    flashCookieOptions(),
  );
  response.cookies.delete(STATE_COOKIE);
  return response;
}
