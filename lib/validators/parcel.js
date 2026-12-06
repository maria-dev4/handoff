import { z } from "zod";
import { PRICING } from "@/config/pricing";

const emptyToUndefined = (value) =>
  value === "" || value == null ? undefined : value;

const objectIdField = (label) =>
  z
    .string()
    .trim()
    .regex(/^[a-f0-9]{24}$/i, `Choose ${label}.`);

const nameField = z
  .string()
  .trim()
  .min(2, "Enter the receiver's full name.")
  .max(80, "Use 80 characters or fewer.");

const phoneField = z
  .string()
  .trim()
  .regex(
    /^(?:\+?88)?01[3-9]\d{8}$/,
    "Enter a valid Bangladeshi mobile number, for example 01712345678.",
  );

const addressField = z
  .string()
  .trim()
  .min(5, "Enter the delivery address.")
  .max(200, "Use 200 characters or fewer.");

const weightField = z.preprocess(
  emptyToUndefined,
  z.coerce
    .number({
      required_error: "Enter the parcel weight.",
      invalid_type_error: "Enter a valid weight.",
    })
    .min(
      PRICING.minWeightKg,
      `Weight must be at least ${PRICING.minWeightKg} kg.`,
    )
    .max(
      PRICING.maxWeightKg,
      `Weight must be ${PRICING.maxWeightKg} kg or less.`,
    ),
);

const productAmountField = z.preprocess(
  (value) => (value === "" || value == null ? 0 : value),
  z.coerce
    .number({ invalid_type_error: "Enter a valid product amount." })
    .int("Use a whole taka amount.")
    .min(0, "Product amount cannot be negative.")
    .max(1000000, "Use 1,000,000 taka or less."),
);

export const parcelSchema = z.object({
  originBranch: objectIdField("a pickup branch"),
  destinationBranch: objectIdField("a delivery branch"),
  receiverName: nameField,
  receiverPhone: phoneField,
  receiverAddress: addressField,
  weightKg: weightField,
  paymentMethod: z.enum(["prepaid", "cod"], {
    errorMap: () => ({ message: "Choose a payment method." }),
  }),
  productAmount: productAmountField,
});

export const cancelParcelSchema = z.object({
  parcelId: objectIdField("a parcel"),
});
