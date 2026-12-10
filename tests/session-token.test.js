import { beforeAll, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { signSession, verifySession } from "@/lib/auth/session-token";

beforeAll(() => {
  process.env.SESSION_SECRET = "test-session-secret";
});

describe("session tokens", () => {
  it("accepts a token signed with a Handoff role", async () => {
    const token = await signSession({
      userId: "64b000000000000000000001",
      role: "customer",
      sessionVersion: 2,
    });

    await expect(verifySession(token)).resolves.toEqual({
      userId: "64b000000000000000000001",
      role: "customer",
      sessionVersion: 2,
    });
  });

  it("rejects a token whose role is not a Handoff role", async () => {
    const token = await new SignJWT({ role: "user", sv: 0 })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("64b000000000000000000002")
      .setIssuedAt()
      .setExpirationTime("60s")
      .sign(new TextEncoder().encode(process.env.SESSION_SECRET));

    await expect(verifySession(token)).resolves.toBeNull();
  });
});
