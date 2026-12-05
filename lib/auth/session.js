import { cookies } from "next/headers";
import {
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession,
} from "@/lib/auth/session-token";

export async function createSession(user) {
  const token = await signSession({
    userId: user._id.toString(),
    role: user.role,
    sessionVersion: user.sessionVersion ?? 0,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, sessionCookieOptions());
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
