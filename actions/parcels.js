"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AppError } from "@/lib/errors";
import { setFlash } from "@/lib/flash-server";
import { authorize } from "@/lib/policy";
import { formObject, zodFieldErrors } from "@/lib/validation";
import { cancelParcelSchema, parcelSchema } from "@/lib/validators/parcel";
import { cancelParcel, createParcel } from "@/services/parcel-service";

const FIELD_BY_CODE = {
  origin_branch_inactive: "originBranch",
  destination_branch_inactive: "destinationBranch",
  weight_invalid: "weightKg",
  product_amount_invalid: "productAmount",
};

function failure(message, fieldErrors = {}) {
  return { ok: false, message, fieldErrors };
}

function failureFrom(error) {
  if (error instanceof AppError) {
    const field = FIELD_BY_CODE[error.code];
    return failure(error.message, field ? { [field]: error.message } : {});
  }

  console.error(error);
  return failure("Something went wrong. Please try again.");
}

async function requireSession() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      error: failure("Your session has expired. Please sign in again."),
    };
  }

  return { user };
}

async function requireActor(action) {
  const access = await requireSession();
  if (access.error) {
    return access;
  }

  try {
    authorize(access.user, action);
  } catch (error) {
    return { error: failure(error.message) };
  }

  return access;
}

export async function createParcelAction(previousState, formData) {
  const access = await requireActor("parcel:create");
  if (access.error) {
    return access.error;
  }

  const parsed = parcelSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  let parcel;

  try {
    parcel = await createParcel(access.user, parsed.data);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/parcels");

  await setFlash({
    tone: "success",
    message: `Parcel booked. Your tracking ID is ${parcel.trackingId}.`,
  });
  redirect(`/dashboard/parcels/${parcel._id}`);
}

export async function cancelParcelAction(previousState, formData) {
  const access = await requireSession();
  if (access.error) {
    return access.error;
  }

  const parsed = cancelParcelSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure("Choose a valid parcel.");
  }

  try {
    await cancelParcel(access.user, parsed.data.parcelId);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/parcels");
  revalidatePath(`/dashboard/parcels/${parsed.data.parcelId}`);

  if (access.user.role === "admin") {
    revalidatePath("/admin");
    revalidatePath("/admin/parcels");
    revalidatePath(`/admin/parcels/${parsed.data.parcelId}`);
    revalidatePath("/admin/payments");
  }

  return {
    ok: true,
    message: "Parcel cancelled. It will not move through the network.",
    fieldErrors: {},
  };
}
