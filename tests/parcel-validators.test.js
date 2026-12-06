import { describe, expect, it } from "vitest";
import {
  cancelParcelSchema,
  parcelSchema,
} from "@/lib/validators/parcel";

const valid = {
  originBranch: "64b7f0c2a1b2c3d4e5f60718",
  destinationBranch: "64b7f0c2a1b2c3d4e5f60719",
  receiverName: "Rahim Uddin",
  receiverPhone: "01712345678",
  receiverAddress: "House 12, Road 7, Dhanmondi, Dhaka",
  weightKg: "1.4",
  paymentMethod: "cod",
  productAmount: "250",
};

describe("parcel validators", () => {
  it("accepts and normalizes a valid booking", () => {
    const result = parcelSchema.safeParse(valid);

    expect(result.success).toBe(true);
    expect(result.data.weightKg).toBe(1.4);
    expect(result.data.productAmount).toBe(250);
  });

  it("defaults an empty product amount to zero", () => {
    const result = parcelSchema.safeParse({
      ...valid,
      paymentMethod: "prepaid",
      productAmount: "",
    });

    expect(result.success).toBe(true);
    expect(result.data.productAmount).toBe(0);
  });

  it("rejects missing branches, bad phones and short addresses", () => {
    const result = parcelSchema.safeParse({
      ...valid,
      originBranch: "",
      receiverPhone: "12345",
      receiverAddress: "A",
    });

    expect(result.success).toBe(false);
    const fields = result.error.issues.map((issue) => issue.path[0]);
    expect(fields).toContain("originBranch");
    expect(fields).toContain("receiverPhone");
    expect(fields).toContain("receiverAddress");
  });

  it("rejects weights outside 0.1 to 50 kg", () => {
    expect(
      parcelSchema.safeParse({ ...valid, weightKg: "0.05" }).success,
    ).toBe(false);
    expect(
      parcelSchema.safeParse({ ...valid, weightKg: "51" }).success,
    ).toBe(false);
    expect(
      parcelSchema.safeParse({ ...valid, weightKg: "" }).success,
    ).toBe(false);
  });

  it("rejects invalid payment methods and negative product amounts", () => {
    expect(
      parcelSchema.safeParse({ ...valid, paymentMethod: "card" }).success,
    ).toBe(false);
    expect(
      parcelSchema.safeParse({ ...valid, productAmount: "-10" }).success,
    ).toBe(false);
  });

  it("validates cancellation IDs", () => {
    expect(
      cancelParcelSchema.safeParse({ parcelId: valid.originBranch }).success,
    ).toBe(true);
    expect(cancelParcelSchema.safeParse({ parcelId: "abc" }).success).toBe(
      false,
    );
  });
});
