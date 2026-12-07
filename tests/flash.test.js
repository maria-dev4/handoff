import { describe, expect, it } from "vitest";
import {
  FLASH_COOKIE,
  FLASH_MAX_AGE,
  FLASH_MAX_MESSAGE,
  decodeFlash,
  encodeFlash,
  flashCookieOptions,
} from "@/lib/flash";
import { paymentFlash } from "@/lib/payment-flash";

describe("flash messages", () => {
  it("round-trips a toast through a cookie-safe value", () => {
    const encoded = encodeFlash({
      tone: "success",
      message: "Profile updated.",
    });

    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeFlash(encoded)).toEqual({
      tone: "success",
      message: "Profile updated.",
    });
  });

  it("defaults unknown tones to info", () => {
    const encoded = encodeFlash({ tone: "unknown", message: "Hello" });

    expect(decodeFlash(encoded)).toEqual({ tone: "info", message: "Hello" });
  });

  it("rejects missing, empty and malformed messages", () => {
    expect(decodeFlash("")).toBeNull();
    expect(decodeFlash(encodeFlash({ message: "   " }))).toBeNull();
    expect(decodeFlash("not-a-valid-payload")).toBeNull();
  });

  it("caps long messages", () => {
    const message = "x".repeat(FLASH_MAX_MESSAGE + 50);

    expect(decodeFlash(encodeFlash({ message })).message).toHaveLength(
      FLASH_MAX_MESSAGE,
    );
  });

  it("uses a short-lived readable cookie", () => {
    const options = flashCookieOptions();

    expect(FLASH_COOKIE).toBe("handoff_flash");
    expect(options.path).toBe("/");
    expect(options.httpOnly).toBe(false);
    expect(options.sameSite).toBe("lax");
    expect(options.maxAge).toBe(FLASH_MAX_AGE);
    expect(options.maxAge).toBeLessThanOrEqual(120);
  });

  it("maps every payment outcome to a toast", () => {
    expect(paymentFlash("success")).toMatchObject({ tone: "success" });
    expect(paymentFlash("cancelled")).toMatchObject({ tone: "info" });
    expect(paymentFlash("failed")).toMatchObject({ tone: "error" });
    expect(paymentFlash("invalid")).toMatchObject({ tone: "error" });
    expect(paymentFlash("error")).toMatchObject({ tone: "error" });
    expect(paymentFlash("something-else")).toEqual(paymentFlash("pending"));
  });
});
