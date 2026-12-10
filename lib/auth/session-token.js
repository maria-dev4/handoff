import { SignJWT, jwtVerify } from "jose";
import { ROLES } from "@/lib/roles";

export const SESSION_COOKIE = "handoff_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

const VALID_ROLES = new Set(Object.values(ROLES));
const encoder = new TextEncoder();

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET is not configured.");
  }
  return encoder.encode(secret);
}

export async function signSession({ userId, role, sessionVersion }) {
  return new SignJWT({ role, sv: sessionVersion ?? 0 })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secretKey());
}

export async function verifySession(token) {
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || !VALID_ROLES.has(payload.role)) {
      return null;
    }
    return {
      userId: payload.sub,
      role: payload.role,
      sessionVersion: payload.sv ?? 0,
    };
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  };
}
