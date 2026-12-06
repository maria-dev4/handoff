import { z } from "zod";

export const initiatePaymentSchema = z.object({
  parcelId: z
    .string()
    .trim()
    .regex(/^[a-f0-9]{24}$/i, "Choose a valid parcel."),
});
