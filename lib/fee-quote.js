import {
  PRICING,
  calculateCharge,
  estimateDeliveryDate,
} from "@/config/pricing";

export function feeQuote({
  originDistrict,
  destinationDistrict,
  weightKg,
  bookedAt = new Date(),
}) {
  if (!originDistrict || !destinationDistrict) {
    return null;
  }

  const weight = Number(weightKg);

  if (
    !Number.isFinite(weight) ||
    weight < PRICING.minWeightKg ||
    weight > PRICING.maxWeightKg
  ) {
    return null;
  }

  const charge = calculateCharge({
    originDistrict,
    destinationDistrict,
    weightKg: weight,
  });

  return {
    ...charge,
    currency: PRICING.currency,
    estimatedDeliveryDate: estimateDeliveryDate({
      bookedAt,
      originDistrict,
      destinationDistrict,
    }),
  };
}
