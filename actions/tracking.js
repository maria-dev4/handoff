"use server";

import { AppError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request";
import { formObject, zodFieldErrors } from "@/lib/validation";
import { trackingSchema } from "@/lib/validators/tracking";
import { trackPublicParcel } from "@/services/tracking-service";

const RATE_LIMIT = 20;
const RATE_WINDOW_MS = 60 * 1000;

function failure(message, fieldErrors = {}) {
  return { ok: false, message, fieldErrors };
}

export async function trackParcelAction(previousState, formData) {
  const ip = await clientIp();
  const limit = rateLimit(`track:${ip}`, {
    limit: RATE_LIMIT,
    windowMs: RATE_WINDOW_MS,
  });

  if (!limit.allowed) {
    const seconds = Math.max(1, Math.ceil(limit.retryAfterMs / 1000));
    return failure(
      `Too many tracking lookups. Please wait ${seconds} seconds and try again.`,
    );
  }

  const parsed = trackingSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Enter a valid tracking ID.",
      zodFieldErrors(parsed.error),
    );
  }

  try {
    const parcel = await trackPublicParcel(parsed.data.trackingId);

    return {
      ok: true,
      tone: "info",
      message: `Showing the latest movement for ${parcel.trackingId}.`,
      parcel,
      fieldErrors: {},
    };
  } catch (error) {
    if (error instanceof AppError) {
      return failure(error.message);
    }

    console.error(
      `Public tracking lookup failed for ${parsed.data.trackingId}.`,
      error,
    );
    return failure("Something went wrong. Please try again.");
  }
}
