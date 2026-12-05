import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import User from "@/models/User";

const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
const shouldRun = Boolean(
  systemBinary || process.env.CI || process.env.RUN_DB_TESTS === "1",
);
const suite = shouldRun ? describe : describe.skip;

suite("auth service", () => {
  let mongod;
  let auth;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-test");
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

    const db = await import("@/lib/db");
    auth = await import("@/services/auth-service");
    await db.connectDB();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(
      collections.map((collection) => collection.deleteMany({})),
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  it("creates a customer and signs in", async () => {
    const user = await auth.signUpCustomer({
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      phone: "01712345678",
      password: "secret123",
    });

    expect(user.role).toBe("customer");
    expect(user.status).toBe("active");

    const signedIn = await auth.signIn({
      email: "ayesha@example.com",
      password: "secret123",
    });

    expect(signedIn._id.toString()).toBe(user._id.toString());
  });

  it("rejects duplicate emails", async () => {
    const input = {
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      phone: "01712345678",
      password: "secret123",
    };

    await auth.signUpCustomer(input);
    await expect(auth.signUpCustomer(input)).rejects.toThrow(
      "An account with this email already exists.",
    );
  });

  it("rejects a wrong password and blocks suspended accounts", async () => {
    const user = await auth.signUpCustomer({
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      phone: "01712345678",
      password: "secret123",
    });

    await expect(
      auth.signIn({ email: "ayesha@example.com", password: "wrong123" }),
    ).rejects.toThrow("Invalid email or password.");

    await User.updateOne({ _id: user._id }, { $set: { status: "suspended" } });

    await expect(
      auth.signIn({ email: "ayesha@example.com", password: "secret123" }),
    ).rejects.toThrow("This account is not active.");
  });

  it("uses a reset token once and invalidates old sessions", async () => {
    const user = await auth.signUpCustomer({
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      phone: "01712345678",
      password: "secret123",
    });

    const result = await auth.requestPasswordReset("ayesha@example.com");
    expect(result.devResetUrl).toContain("/reset-password/");

    const token = result.devResetUrl.split("/reset-password/")[1];
    expect(await auth.isResetTokenValid(token)).toBe(true);

    await auth.resetPassword({ token, password: "newsecret123" });

    expect(await auth.isResetTokenValid(token)).toBe(false);
    await expect(
      auth.resetPassword({ token, password: "another123" }),
    ).rejects.toThrow("This reset link is invalid or has expired.");

    const refreshed = await User.findById(user._id).lean();
    expect(refreshed.sessionVersion).toBe(1);

    await expect(
      auth.signIn({ email: "ayesha@example.com", password: "secret123" }),
    ).rejects.toThrow("Invalid email or password.");

    const signedIn = await auth.signIn({
      email: "ayesha@example.com",
      password: "newsecret123",
    });
    expect(signedIn).toBeTruthy();
  });

  it("does not reveal whether an email exists", async () => {
    const result = await auth.requestPasswordReset("missing@example.com");
    expect(result.delivered).toBe(false);
    expect(result.devResetUrl).toBeNull();
  });
});
