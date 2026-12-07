import { connectDB } from "@/lib/db";
import { AppError, isDuplicateKey, notFound } from "@/lib/errors";
import { pageMeta } from "@/lib/pagination";
import { searchFilter } from "@/lib/search";
import Branch from "@/models/Branch";

function isObjectId(value) {
  return /^[a-f0-9]{24}$/i.test(String(value || ""));
}

function locationOf({ lat, lng }) {
  if (lat == null || lng == null) {
    return null;
  }
  return { lat, lng };
}

function duplicateCode() {
  return new AppError(
    "A branch with this code already exists.",
    409,
    "branch_code_taken",
  );
}

export async function listBranches({ search = "", status = "all", page } = {}) {
  await connectDB();

  const filter = {};
  const term = searchFilter(["name", "code", "district", "address"], search);
  if (term) {
    Object.assign(filter, term);
  }
  if (status === "active") {
    filter.isActive = true;
  }
  if (status === "inactive") {
    filter.isActive = false;
  }

  const total = await Branch.countDocuments(filter);
  const meta = pageMeta(total, page);
  const branches = await Branch.find(filter)
    .sort({ isActive: -1, name: 1 })
    .skip(meta.skip)
    .limit(meta.limit)
    .lean();

  return { branches, ...meta };
}

export async function listActiveBranches() {
  await connectDB();
  return Branch.find({ isActive: true }).sort({ name: 1 }).lean();
}

export async function listBranchOptions() {
  await connectDB();
  return Branch.find({})
    .select("name code isActive")
    .sort({ name: 1 })
    .lean();
}

export async function getBranchById(id) {
  if (!isObjectId(id)) {
    return null;
  }
  await connectDB();
  return Branch.findById(id).lean();
}

export async function createBranch(input) {
  await connectDB();

  if (await Branch.exists({ code: input.code })) {
    throw duplicateCode();
  }

  try {
    return await Branch.create({
      name: input.name,
      code: input.code,
      division: input.division,
      district: input.district,
      address: input.address,
      phone: input.phone,
      location: locationOf(input) ?? undefined,
      isActive: input.isActive,
    });
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw duplicateCode();
    }
    throw error;
  }
}

export async function updateBranch(id, input) {
  if (!isObjectId(id)) {
    throw notFound("Branch not found.");
  }

  await connectDB();

  const branch = await Branch.findById(id);
  if (!branch) {
    throw notFound("Branch not found.");
  }

  const codeOwner = await Branch.exists({
    code: input.code,
    _id: { $ne: branch._id },
  });
  if (codeOwner) {
    throw duplicateCode();
  }

  branch.name = input.name;
  branch.code = input.code;
  branch.division = input.division;
  branch.district = input.district;
  branch.address = input.address;
  branch.phone = input.phone;
  branch.location = locationOf(input) ?? undefined;
  branch.isActive = input.isActive;

  try {
    await branch.save();
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw duplicateCode();
    }
    throw error;
  }

  return branch;
}

export async function setBranchActive(id, isActive) {
  if (!isObjectId(id)) {
    throw notFound("Branch not found.");
  }

  await connectDB();

  const branch = await Branch.findById(id);
  if (!branch) {
    throw notFound("Branch not found.");
  }

  if (branch.isActive !== isActive) {
    branch.isActive = isActive;
    await branch.save();
  }

  return branch;
}
