import { describe, expect, it } from "vitest";
import { generateTrackingId } from "@/lib/tracking-id";

describe("tracking IDs", () => {
  it("uses the BEC-XXXXXXXX format with unambiguous characters", () => {
    for (let index = 0; index < 50; index += 1) {
      expect(generateTrackingId()).toMatch(/^BEC-[A-HJ-NP-Z2-9]{8}$/);
    }
  });

  it("generates unique IDs across many calls", () => {
    const ids = new Set(
      Array.from({ length: 200 }, () => generateTrackingId()),
    );
    expect(ids.size).toBe(200);
  });
});
