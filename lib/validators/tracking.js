import { z } from "zod";

export const trackingSchema = z.object({
  trackingId: z
    .string()
    .trim()
    .min(1, "Enter your tracking ID.")
    .max(24, "Enter a valid tracking ID.")
    .regex(
      /^(?:BEC-[A-Z0-9]{8}|DEMO\d{8})$/i,
      "Enter a valid tracking ID, for example BEC-4F8K2M9A.",
    ),
});
