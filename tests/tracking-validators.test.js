import { describe, expect, it } from "vitest";
import { trackingSchema } from "@/lib/validators/tracking";

function parse(trackingId) {
  return trackingSchema.safeParse({ trackingId });
}

describe("public tracking ID validation", () => {
  it("accepts generated BEC IDs regardless of case and surrounding spaces", () => {
    for (const id of [
      "BEC-4F8K2M9A",
      "bec-4f8k2m9a",
      "  Bec-4F8K2m9A  ",
    ]) {
      const result = parse(id);
      expect(result.success).toBe(true);
      expect(result.data.trackingId).toBe(id.trim());
    }
  });

  it("accepts seeded demo IDs regardless of case", () => {
    for (const id of ["DEMO00000003", "demo00000003", "  Demo00000003  "]) {
      const result = parse(id);
      expect(result.success).toBe(true);
      expect(result.data.trackingId).toBe(id.trim());
    }
  });

  it("rejects malformed or junk input", () => {
    const invalid = [
      "",
      " ",
      "BEC-4F8K2M9",
      "BEC-4F8K2M9AB",
      "BEC 4F8K2M9A",
      "BEC-4F8K2M9A!",
      "BEC-4F8K2M9A<script>",
      "DEMO0000003",
      "DEMO000000003",
      "HELLO1234567",
      "'; DROP TABLE parcels; --",
      "BEC-4F8K2M9A".repeat(2),
    ];

    for (const id of invalid) {
      expect(parse(id).success).toBe(false);
    }
  });
});
