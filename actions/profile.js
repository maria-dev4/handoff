"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AppError } from "@/lib/errors";
import { authorize } from "@/lib/policy";
import { formObject, zodFieldErrors } from "@/lib/validation";
import { profileSchema } from "@/lib/validators/auth";
import { updateProfile } from "@/services/auth-service";

export async function updateProfileAction(previousState, formData) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      ok: false,
      message: "Your session has expired. Please sign in again.",
      fieldErrors: {},
    };
  }

  try {
    authorize(user, "profile:update");

    const parsed = profileSchema.safeParse(formObject(formData));

    if (!parsed.success) {
      return {
        ok: false,
        message: "Please fix the highlighted fields.",
        fieldErrors: zodFieldErrors(parsed.error),
      };
    }

    const updated = await updateProfile(user._id, parsed.data);

    revalidatePath("/dashboard", "layout");
    revalidatePath("/dashboard/profile");

    return {
      ok: true,
      message: "Profile updated.",
      name: updated.name,
      picture: updated.picture || "",
      fieldErrors: {},
    };
  } catch (error) {
    if (error instanceof AppError) {
      return { ok: false, message: error.message, fieldErrors: {} };
    }
    console.error("Profile update failed", error);
    return {
      ok: false,
      message: "Something went wrong. Please try again.",
      fieldErrors: {},
    };
  }
}
