import { describe, expect, it } from "vitest";
import {
  PRICING,
  calculateCharge,
  estimateDeliveryDate,
} from "@/config/pricing";

const dhaka = "Dhaka";
const chattogram = "Chattogram";

describe("pricing", () => {
  it("charges the Dhaka-to-Dhaka base rate up to one kilogram", () => {
    expect(
      calculateCharge({
        originDistrict: dhaka,
        destinationDistrict: dhaka,
        weightKg: 0.1,
      }),
    ).toEqual({
      base: PRICING.dhakaToDhakaBase,
      billableKg: 1,
      extraKg: 0,
      extraCharge: 0,
      total: PRICING.dhakaToDhakaBase,
    });
  });

  it("rounds billable weight up and charges extra kilograms", () => {
    const charge = calculateCharge({
      originDistrict: dhaka,
      destinationDistrict: chattogram,
      weightKg: 2.1,
    });

    expect(charge.base).toBe(PRICING.otherBase);
    expect(charge.billableKg).toBe(3);
    expect(charge.extraKg).toBe(2);
    expect(charge.extraCharge).toBe(PRICING.extraPerKg * 2);
    expect(charge.total).toBe(PRICING.otherBase + PRICING.extraPerKg * 2);
  });

  it("rejects weights outside the supported range", () => {
    expect(() =>
      calculateCharge({
        originDistrict: dhaka,
        destinationDistrict: dhaka,
        weightKg: 0,
      }),
    ).toThrow(RangeError);

    expect(() =>
      calculateCharge({
        originDistrict: dhaka,
        destinationDistrict: dhaka,
        weightKg: PRICING.maxWeightKg + 0.1,
      }),
    ).toThrow(RangeError);
  });

  it("estimates one day for the same district and two otherwise", () => {
    const bookedAt = new Date("2026-01-10T12:00:00Z");
    const same = estimateDeliveryDate({
      originDistrict: dhaka,
      destinationDistrict: dhaka,
      bookedAt,
    });
    const other = estimateDeliveryDate({
      originDistrict: dhaka,
      destinationDistrict: chattogram,
      bookedAt,
    });

    expect(Math.round((same - bookedAt) / 86400000)).toBe(
      PRICING.sameDistrictEtaDays,
    );
    expect(Math.round((other - bookedAt) / 86400000)).toBe(
      PRICING.otherEtaDays,
    );
  });
});
