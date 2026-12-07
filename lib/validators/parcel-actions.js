import { z } from "zod";
import { FAILURE_REASONS } from "@/config/statuses";

const emptyToUndefined = (value) =>
  value === "" || value == null ? undefined : value;

const objectIdField = (label) =>
  z
    .string()
    .trim()
    .regex(/^[a-f0-9]{24}$/i, `Choose ${label}.`);

const TRANSITION_ACTIONS = [
  "receive_at_origin",
  "dispatch",
  "dispatch_local",
  "receive_incoming",
  "send_out_for_delivery",
  "deliver",
  "fail",
  "retry",
];

export const transitionSchema = z
  .object({
    parcelId: objectIdField("a parcel"),
    action: z.enum(TRANSITION_ACTIONS, {
      errorMap: () => ({ message: "Choose a valid parcel action." }),
    }),
    reason: z.preprocess(
      emptyToUndefined,
      z
        .enum(FAILURE_REASONS, {
          errorMap: () => ({
            message: "Choose a reason for the failed delivery.",
          }),
        })
        .optional(),
    ),
    note: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .max(500, "Use 500 characters or fewer for the note.")
        .optional(),
    ),
  })
  .superRefine((data, context) => {
    if (data.action !== "fail") {
      return;
    }

    if (!data.reason) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "Choose a reason for the failed delivery.",
      });
    }

    if (data.reason === "other" && !data.note) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["note"],
        message: "Add a note explaining the failed delivery.",
      });
    }
  });

export const codCollectionSchema = z.object({
  parcelId: objectIdField("a parcel"),
  amountCollected: z.preprocess(
    emptyToUndefined,
    z.coerce
      .number({
        required_error: "Enter the cash amount collected.",
        invalid_type_error: "Enter a valid cash amount.",
      })
      .int("Use a whole taka amount.")
      .min(1, "Enter the cash amount collected.")
      .max(1000000, "Use 1,000,000 taka or less."),
  ),
});
