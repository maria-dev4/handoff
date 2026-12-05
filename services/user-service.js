import { hashPassword } from "@/lib/auth/password";
import { connectDB } from "@/lib/db";
import { AppError, isDuplicateKey, notFound } from "@/lib/errors";
import { pageMeta } from "@/lib/pagination";
import { ROLES } from "@/lib/roles";
import { searchFilter } from "@/lib/search";
import Branch from "@/models/Branch";
import User from "@/models/User";

const USER_FIELDS = "name email role status phone branch createdAt";
const STATUSES = new Set(["active", "suspended", "deactivated"]);

function isObjectId(value) {
  return /^[a-f0-9]{24}$/i.test(String(value || ""));
}

function duplicateEmail() {
  return new AppError(
    "An account with this email already exists.",
    409,
    "email_taken",
  );
}

function invalidBranch() {
  return new AppError(
    "Choose an active branch for this operator.",
    422,
    "branch_invalid",
  );
}

async function requireActiveBranch(branchId) {
  if (!isObjectId(branchId)) {
    throw invalidBranch();
  }

  const branch = await Branch.findOne({
    _id: branchId,
    isActive: true,
  }).lean();

  if (!branch) {
    throw invalidBranch();
  }

  return branch;
}

export async function listUsers({
  search = "",
  role = "all",
  status = "all",
  page,
} = {}) {
  await connectDB();

  const filter = {};
  const term = searchFilter(["name", "email", "phone"], search);
  if (term) {
    Object.assign(filter, term);
  }
  if (Object.values(ROLES).includes(role)) {
    filter.role = role;
  }
  if (STATUSES.has(status)) {
    filter.status = status;
  }

  const total = await User.countDocuments(filter);
  const meta = pageMeta(total, page);
  const users = await User.find(filter)
    .select(USER_FIELDS)
    .populate({ path: "branch", select: "name code isActive" })
    .sort({ createdAt: -1 })
    .skip(meta.skip)
    .limit(meta.limit)
    .lean();

  return { users, ...meta };
}

export async function getOperatorById(id) {
  if (!isObjectId(id)) {
    return null;
  }

  await connectDB();

  return User.findOne({ _id: id, role: ROLES.OPERATOR })
    .select(USER_FIELDS)
    .populate({ path: "branch", select: "name code isActive" })
    .lean();
}

export async function createOperator(input) {
  await connectDB();

  if (await User.exists({ email: input.email })) {
    throw duplicateEmail();
  }

  await requireActiveBranch(input.branchId);

  const passwordHash = await hashPassword(input.password);

  try {
    return await User.create({
      name: input.name,
      email: input.email,
      phone: input.phone || null,
      passwordHash,
      role: ROLES.OPERATOR,
      status: "active",
      branch: input.branchId,
    });
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw duplicateEmail();
    }
    throw error;
  }
}

export async function updateOperator(id, input) {
  if (!isObjectId(id)) {
    throw notFound("Operator not found.");
  }

  await connectDB();

  const operator = await User.findOne({ _id: id, role: ROLES.OPERATOR });
  if (!operator) {
    throw notFound("Operator not found.");
  }

  await requireActiveBranch(input.branchId);

  operator.name = input.name;
  operator.phone = input.phone || null;
  operator.branch = input.branchId;
  await operator.save();

  return operator;
}

export async function setUserStatus(actor, userId, status) {
  if (!STATUSES.has(status)) {
    throw new AppError("Choose a valid account status.", 422, "status_invalid");
  }

  if (!isObjectId(userId)) {
    throw notFound("User not found.");
  }

  if (String(actor._id) === String(userId)) {
    throw new AppError(
      "You cannot change your own account status.",
      400,
      "self_status",
    );
  }

  await connectDB();

  const target = await User.findById(userId);
  if (!target) {
    throw notFound("User not found.");
  }

  if (target.role === ROLES.ADMIN) {
    throw new AppError(
      "Administrator accounts cannot be changed here.",
      403,
      "admin_protected",
    );
  }

  if (target.status === status) {
    return target;
  }

  if (status === "active" && target.role === ROLES.OPERATOR) {
    const branch = target.branch
      ? await Branch.findOne({ _id: target.branch, isActive: true }).lean()
      : null;

    if (!branch) {
      throw new AppError(
        "Assign an active branch before reactivating this operator.",
        409,
        "branch_inactive",
      );
    }
  }

  target.status = status;
  target.sessionVersion = (target.sessionVersion ?? 0) + 1;
  await target.save();

  return target;
}
