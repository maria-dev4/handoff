import { describe, expect, it } from "vitest";
import { feeQuote } from "@/lib/fee-quote";

const bookedAt = new Date("2026-01-10T09:00:00.000Z");

function daysBetween(from, to) {
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}

describe("public fee calculator quote", () => {
  it("quotes the Dhaka to Dhaka base for a parcel under one kg", () => {
    const quote = feeQuote({
      originDistrict: "Dhaka",
      destinationDistrict: "Dhaka",
      weightKg: 0.4,
      bookedAt,
    });

    expect(quote).toMatchObject({
      currency: "BDT",
      base: 60,
      billableKg: 1,
      extraKg: 0,
      extraCharge: 0,
      total: 60,
    });
  });

  it("rounds the billable weight up and charges each extra kg", () => {
    const quote = feeQuote({
      originDistrict: "Dhaka",
      destinationDistrict: "Chattogram",
      weightKg: 2.4,
      bookedAt,
    });

    expect(quote).toMatchObject({
      base: 120,
      billableKg: 3,
      extraKg: 2,
      extraCharge: 40,
      total: 160,
    });
  });

  it("adds a one day estimate inside a district and two days elsewhere", () => {
    const local = feeQuote({
      originDistrict: "Khulna",
      destinationDistrict: "Khulna",
      weightKg: 1,
      bookedAt,
    });
    const nationwide = feeQuote({
      originDistrict: "Khulna",
      destinationDistrict: "Sylhet",
      weightKg: 1,
      bookedAt,
    });

    expect(daysBetween(bookedAt, local.estimatedDeliveryDate)).toBe(1);
    expect(daysBetween(bookedAt, nationwide.estimatedDeliveryDate)).toBe(2);
  });

  it("accepts a numeric string from the weight input", () => {
    const quote = feeQuote({
      originDistrict: "Rajshahi",
      destinationDistrict: "Rangpur",
      weightKg: "1.2",
      bookedAt,
    });

    expect(quote.total).toBe(140);
    expect(quote.billableKg).toBe(2);
  });

  it("returns null instead of a price for missing or invalid input", () => {
    const base = {
      originDistrict: "Dhaka",
      destinationDistrict: "Dhaka",
      weightKg: 1,
      bookedAt,
    };

    expect(feeQuote({ ...base, originDistrict: "" })).toBeNull();
    expect(feeQuote({ ...base, destinationDistrict: null })).toBeNull();
    expect(feeQuote({ ...base, weightKg: "" })).toBeNull();
    expect(feeQuote({ ...base, weightKg: 0 })).toBeNull();
    expect(feeQuote({ ...base, weightKg: 50.1 })).toBeNull();
    expect(feeQuote({ ...base, weightKg: "heavy" })).toBeNull();
  });
});
