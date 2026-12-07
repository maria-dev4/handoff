"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { AppError } from "@/lib/errors";
import { setFlash } from "@/lib/flash-server";
import { authorize } from "@/lib/policy";
import { formObject, zodFieldErrors } from "@/lib/validation";
import {
  branchSchema,
  branchStatusSchema,
} from "@/lib/validators/branch";
import {
  createOperatorSchema,
  updateOperatorSchema,
} from "@/lib/validators/operator";
import { userStatusSchema } from "@/lib/validators/user";
import {
  createBranch,
  setBranchActive,
  updateBranch,
} from "@/services/branch-service";
import {
  createOperator,
  setUserStatus,
  updateOperator,
} from "@/services/user-service";

const FIELD_BY_CODE = {
  branch_code_taken: "code",
  email_taken: "email",
  branch_invalid: "branchId",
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

async function requireAdmin(action) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      error: failure("Your session has expired. Please sign in again."),
    };
  }

  try {
    authorize(user, action);
  } catch (error) {
    return { error: failure(error.message) };
  }

  return { user };
}

export async function createBranchAction(previousState, formData) {
  const access = await requireAdmin("branch:manage");
  if (access.error) {
    return access.error;
  }

  const parsed = branchSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  try {
    await createBranch(parsed.data);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/admin/branches");
  revalidatePath("/admin/operators");
  await setFlash({ tone: "success", message: "Branch created." });
  redirect("/admin/branches");
}

export async function updateBranchAction(previousState, formData) {
  const access = await requireAdmin("branch:manage");
  if (access.error) {
    return access.error;
  }

  const branchId = String(formData.get("branchId") || "");
  const parsed = branchSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  try {
    await updateBranch(branchId, parsed.data);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/admin/branches");
  revalidatePath(`/admin/branches/${branchId}`);
  revalidatePath("/admin/operators");
  await setFlash({ tone: "success", message: "Branch details updated." });
  redirect("/admin/branches");
}

export async function toggleBranchStatusAction(previousState, formData) {
  const access = await requireAdmin("branch:manage");
  if (access.error) {
    return access.error;
  }

  const branchId = String(formData.get("branchId") || "");
  const parsed = branchStatusSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure("Choose a valid branch status.");
  }

  let branch;

  try {
    branch = await setBranchActive(branchId, parsed.data.isActive);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/admin/branches");
  revalidatePath(`/admin/branches/${branchId}`);
  revalidatePath("/admin/operators");

  return {
    ok: true,
    message: branch.isActive ? "Branch activated." : "Branch deactivated.",
    fieldErrors: {},
  };
}

export async function createOperatorAction(previousState, formData) {
  const access = await requireAdmin("operator:manage");
  if (access.error) {
    return access.error;
  }

  const parsed = createOperatorSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  try {
    await createOperator(parsed.data);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/admin/operators");
  revalidatePath("/admin/users");
  await setFlash({ tone: "success", message: "Operator created." });
  redirect("/admin/operators");
}

export async function updateOperatorAction(previousState, formData) {
  const access = await requireAdmin("operator:manage");
  if (access.error) {
    return access.error;
  }

  const operatorId = String(formData.get("operatorId") || "");
  const parsed = updateOperatorSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure(
      "Please fix the highlighted fields.",
      zodFieldErrors(parsed.error),
    );
  }

  try {
    await updateOperator(operatorId, parsed.data);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/admin/operators");
  revalidatePath(`/admin/operators/${operatorId}`);
  revalidatePath("/admin/users");
  await setFlash({
    tone: "success",
    message: "Operator updated. Branch assignment saved.",
  });
  redirect("/admin/operators");
}

export async function setUserStatusAction(previousState, formData) {
  const access = await requireAdmin("user:manage");
  if (access.error) {
    return access.error;
  }

  const userId = String(formData.get("userId") || "");
  const parsed = userStatusSchema.safeParse(formObject(formData));

  if (!parsed.success) {
    return failure("Choose a valid account status.");
  }

  try {
    await setUserStatus(access.user, userId, parsed.data.status);
  } catch (error) {
    return failureFrom(error);
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin/operators");
  revalidatePath(`/admin/operators/${userId}`);

  const messages = {
    active: "Account reactivated.",
    suspended: "Account suspended.",
    deactivated: "Account deactivated.",
  };

  return {
    ok: true,
    message: messages[parsed.data.status],
    fieldErrors: {},
  };
}
