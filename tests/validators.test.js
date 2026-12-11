import { describe, expect, it } from "vitest";
import { profileSchema, signupSchema } from "@/lib/validators/auth";

const validSignup = {
  name: "Ayesha Rahman",
  email: "Ayesha@Example.com",
  phone: "01712345678",
  password: "secret123",
  confirmPassword: "secret123",
};

describe("auth validators", () => {
  it("normalizes email and accepts a valid signup", () => {
    const result = signupSchema.safeParse(validSignup);
    expect(result.success).toBe(true);
    expect(result.data.email).toBe("ayesha@example.com");
  });

  it("requires a strong enough password", () => {
    expect(
      signupSchema.safeParse({ ...validSignup, password: "short1" }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        ...validSignup,
        password: "onlyletters",
        confirmPassword: "onlyletters",
      }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({
        ...validSignup,
        password: "12345678",
        confirmPassword: "12345678",
      }).success,
    ).toBe(false);
  });

  it("rejects mismatched passwords on the confirm field", () => {
    const result = signupSchema.safeParse({
      ...validSignup,
      confirmPassword: "different123",
    });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].path[0]).toBe("confirmPassword");
  });

  it("requires exactly 11 numeric digits for the phone", () => {
    expect(
      signupSchema.safeParse({ ...validSignup, phone: "15551234567" }).success,
    ).toBe(true);
    expect(
      signupSchema.safeParse({ ...validSignup, phone: "01712345678" }).success,
    ).toBe(true);
    expect(
      signupSchema.safeParse({ ...validSignup, phone: "12345" }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({ ...validSignup, phone: "1555123456" }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({ ...validSignup, phone: "155512345678" }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({ ...validSignup, phone: "1555-1234567" }).success,
    ).toBe(false);
    expect(
      signupSchema.safeParse({ ...validSignup, phone: "1555abc4567" }).success,
    ).toBe(false);
  });

  it("treats empty optional profile fields as absent", () => {
    const result = profileSchema.safeParse({
      name: "Ayesha Rahman",
      phone: "",
      picture: "",
    });
    expect(result.success).toBe(true);
    expect(result.data.phone).toBeUndefined();
    expect(result.data.picture).toBeUndefined();
  });

  it("rejects non-http picture URLs", () => {
    expect(
      profileSchema.safeParse({
        name: "Ayesha Rahman",
        picture: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });
});
