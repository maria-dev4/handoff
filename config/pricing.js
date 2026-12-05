export const PRICING = {
  currency: "BDT",
  dhakaToDhakaBase: 60,
  otherBase: 120,
  baseWeightKg: 1,
  extraPerKg: 20,
  minWeightKg: 0.1,
  maxWeightKg: 50,
  sameDistrictEtaDays: 1,
  otherEtaDays: 2,
};

const DHAKA = "Dhaka";

export function calculateCharge({ originDistrict, destinationDistrict, weightKg }) {
  if (!Number.isFinite(weightKg)) {
    throw new RangeError("Weight must be a number.");
  }
  if (weightKg < PRICING.minWeightKg || weightKg > PRICING.maxWeightKg) {
    throw new RangeError(
      `Weight must be between ${PRICING.minWeightKg} and ${PRICING.maxWeightKg} kg.`,
    );
  }

  const billableKg = Math.max(PRICING.baseWeightKg, Math.ceil(weightKg));
  const isDhakaToDhaka =
    originDistrict === DHAKA && destinationDistrict === DHAKA;
  const base = isDhakaToDhaka ? PRICING.dhakaToDhakaBase : PRICING.otherBase;
  const extraKg = Math.max(0, billableKg - PRICING.baseWeightKg);
  const extraCharge = extraKg * PRICING.extraPerKg;

  return {
    base,
    billableKg,
    extraKg,
    extraCharge,
    total: base + extraCharge,
  };
}

export function estimateDeliveryDate({
  bookedAt = new Date(),
  originDistrict,
  destinationDistrict,
}) {
  const days =
    originDistrict === destinationDistrict
      ? PRICING.sameDistrictEtaDays
      : PRICING.otherEtaDays;
  const date = new Date(bookedAt);
  date.setDate(date.getDate() + days);
  return date;
}
