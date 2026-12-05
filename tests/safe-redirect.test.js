import { describe, expect, it } from "vitest";
import { safeRedirectPath } from "@/lib/safe-redirect";

const fallback = "/dashboard";

describe("safe redirect paths", () => {
  it("keeps internal paths and their query strings", () => {
    expect(safeRedirectPath("/admin", fallback)).toBe("/admin");
    expect(safeRedirectPath("/dashboard/parcels?page=2", fallback)).toBe(
      "/dashboard/parcels?page=2",
    );
  });

  it("falls back for empty or missing values", () => {
    expect(safeRedirectPath("", fallback)).toBe(fallback);
    expect(safeRedirectPath("   ", fallback)).toBe(fallback);
    expect(safeRedirectPath(null, fallback)).toBe(fallback);
  });

  it("blocks absolute, protocol-relative and backslash redirects", () => {
    expect(safeRedirectPath("https://evil.example", fallback)).toBe(fallback);
    expect(safeRedirectPath("//evil.example", fallback)).toBe(fallback);
    expect(safeRedirectPath("/\\evil.example", fallback)).toBe(fallback);
    expect(safeRedirectPath("javascript:alert(1)", fallback)).toBe(fallback);
  });
});
