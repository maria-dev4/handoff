"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AppError } from "@/lib/errors";
import { formObject, zodFieldErrors } from "@/lib/validation";
import {
  codCollectionSchema,
  transitionSchema,
} from "@/lib/validators/parcel-actions";
import { recordCodCollection } from "@/services/cod-service";
import { transitionParcel } from "@/services/parcel-transitions";

const ALLOWED_ROLES = ["operator", "admin"];

const TRANSITION_MESSAGES = {
  receive_at_origin: "Parcel received at your branch.",
  dispatch: "Parcel dispatched to its destination branch.",
  dispatch_local: "Parcel is out for delivery.",
  receive_incoming: "Incoming parcel received at your branch.",
  send_out_for_delivery: "Parcel is out for delivery.",
  deliver: "Parcel marked delivered.",
  fail: "Delivery marked as failed. You can retry from this page.",
  retry: "Retry started. The parcel is out for delivery again.",
};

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

async function requireStaff() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      error: failure("Your session has expired. Please sign in again."),
    };
  }

  if (!ALLOWED_ROLES.includes(user.role)) {
    return { error: failure("You do not have permission to do that.") };
  }

  return { user };
}

export async function operatorTransitionAction(previousState, formData) {
  const access = await requireStaff();
  if (access.error) {
    return access.error;
  }

  const parsed = transitionSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  const { parcelId, action, reason, note } = parsed.data;

  try {
    await transitionParcel(access.user, parcelId, action, { reason, note });
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/operator");
  revalidatePath("/operator/parcels");
  revalidatePath(`/operator/parcels/${parcelId}`);
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/parcels/${parcelId}`);

  return {
    ok: true,
    message: TRANSITION_MESSAGES[action],
    fieldErrors: {},
  };
}

export async function recordCodCollectionAction(previousState, formData) {
  const access = await requireStaff();
  if (access.error) {
    return access.error;
  }

  const parsed = codCollectionSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  const { parcelId, amountCollected } = parsed.data;

  try {
    await recordCodCollection(access.user, parcelId, amountCollected);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/operator");
  revalidatePath("/operator/parcels");
  revalidatePath(`/operator/parcels/${parcelId}`);
  revalidatePath(`/dashboard/parcels/${parcelId}`);

  return {
    ok: true,
    message: "Cash collection recorded. You can now mark this parcel delivered.",
    fieldErrors: {},
  };
}
