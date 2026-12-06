"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AppError } from "@/lib/errors";
import { formObject, zodFieldErrors } from "@/lib/validation";
import { initiatePaymentSchema } from "@/lib/validators/payment";
import { initiatePayment } from "@/services/payment-service";

function failure(message, fieldErrors = {}) {
  return { ok: false, message, fieldErrors };
}

function failureFrom(error) {
  if (error instanceof AppError) {
    return failure(error.message);
  }

  console.error(error);
  return failure("Something went wrong. Please try again.");
}

export async function initiatePaymentAction(previousState, formData) {
  const user = await getCurrentUser();

  if (!user) {
    return failure("Your session has expired. Please sign in again.");
  }

  const parsed = initiatePaymentSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Choose a valid parcel.",
      zodFieldErrors(parsed.error),
    );
  }

  let result;

  try {
    result = await initiatePayment(user, parsed.data.parcelId);
  } catch (error) {
    return failureFrom(error);
  }

  redirect(result.gatewayUrl);
}
