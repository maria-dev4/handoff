import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import Branch from "@/models/Branch";
import User from "@/models/User";

const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
const shouldRun = Boolean(
  systemBinary || process.env.CI || process.env.RUN_DB_TESTS === "1",
);
const suite = shouldRun ? describe : describe.skip;

const actor = { _id: new mongoose.Types.ObjectId(), role: "admin" };

function operatorInput(branchId, overrides = {}) {
  return {
    name: "Tanvir Hasan",
    email: "tanvir@example.com",
    phone: "01812345678",
    password: "secret123",
    branchId: String(branchId),
    ...overrides,
  };
}

suite("admin services", () => {
  let mongod;
  let branches;
  let users;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-admin-test");

    const db = await import("@/lib/db");
    branches = await import("@/services/branch-service");
    users = await import("@/services/user-service");
    await db.connectDB();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(
      collections.map((collection) => collection.deleteMany({})),
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  async function makeBranch(overrides = {}) {
    return branches.createBranch({
      name: "Dhanmondi Branch",
      code: "DHK-DHN",
      division: "Dhaka",
      district: "Dhaka",
      address: "House 12, Road 7, Dhanmondi",
      phone: "01712345678",
      isActive: true,
      ...overrides,
    });
  }

  it("creates branches and paginates searches", async () => {
    await makeBranch();
    await makeBranch({
      name: "Uttara Branch",
      code: "DHK-UTR",
      address: "Sector 7, Uttara",
    });

    const all = await branches.listBranches();
    expect(all.total).toBe(2);
    expect(all.page).toBe(1);

    const search = await branches.listBranches({ search: "uttara" });
    expect(search.total).toBe(1);
    expect(search.branches[0].code).toBe("DHK-UTR");

    const active = await branches.listActiveBranches();
    expect(active).toHaveLength(2);

    await branches.setBranchActive(search.branches[0]._id, false);

    const inactive = await branches.listBranches({ status: "inactive" });
    expect(inactive.total).toBe(1);
    expect(await branches.listActiveBranches()).toHaveLength(1);
  });

  it("rejects duplicate branch codes", async () => {
    await makeBranch();
    await expect(makeBranch()).rejects.toThrow(
      "A branch with this code already exists.",
    );
  });

  it("updates a branch and clears coordinates", async () => {
    const branch = await makeBranch({ lat: 23.7461, lng: 90.3742 });

    const updated = await branches.updateBranch(branch._id, {
      name: "Dhanmondi Branch",
      code: "DHK-DHN",
      division: "Dhaka",
      district: "Dhaka",
      address: "House 12, Road 7, Dhanmondi",
      phone: "01712345678",
      isActive: false,
    });

    expect(updated.isActive).toBe(false);

    const reloaded = await branches.getBranchById(branch._id);
    expect(reloaded.name).toBe("Dhanmondi Branch");
    expect(reloaded.location?.lat).toBeUndefined();
    expect(reloaded.location?.lng).toBeUndefined();
  });

  it("creates an operator on an active branch", async () => {
    const branch = await makeBranch();
    const operator = await users.createOperator(operatorInput(branch._id));

    expect(operator.role).toBe("operator");
    expect(operator.status).toBe("active");
    expect(String(operator.branch)).toBe(String(branch._id));

    const list = await users.listUsers({ role: "operator" });
    expect(list.total).toBe(1);
    expect(list.users[0].branch.name).toBe("Dhanmondi Branch");

    const detail = await users.getOperatorById(operator._id);
    expect(detail.email).toBe("tanvir@example.com");
  });

  it("refuses duplicate emails and inactive branches", async () => {
    const branch = await makeBranch();
    await users.createOperator(operatorInput(branch._id));

    await expect(
      users.createOperator(operatorInput(branch._id)),
    ).rejects.toThrow("An account with this email already exists.");

    const inactive = await makeBranch({
      name: "Closed Branch",
      code: "DHK-CLS",
      isActive: false,
    });

    await expect(
      users.createOperator(
        operatorInput(inactive._id, { email: "other@example.com" }),
      ),
    ).rejects.toThrow("Choose an active branch for this operator.");
  });

  it("moves an operator between active branches", async () => {
    const first = await makeBranch();
    const second = await makeBranch({
      name: "Uttara Branch",
      code: "DHK-UTR",
      address: "Sector 7, Uttara",
    });
    const operator = await users.createOperator(operatorInput(first._id));

    await users.updateOperator(operator._id, {
      name: "Tanvir H.",
      phone: "01712345678",
      branchId: String(second._id),
    });

    const reloaded = await users.getOperatorById(operator._id);
    expect(reloaded.name).toBe("Tanvir H.");
    expect(reloaded.branch.code).toBe("DHK-UTR");
  });

  it("suspends and reactivates accounts with a session bump", async () => {
    const branch = await makeBranch();
    const operator = await users.createOperator(operatorInput(branch._id));

    await users.setUserStatus(actor, operator._id, "suspended");

    let stored = await User.findById(operator._id).lean();
    expect(stored.status).toBe("suspended");
    expect(stored.sessionVersion).toBe(1);

    await users.setUserStatus(actor, operator._id, "active");

    stored = await User.findById(operator._id).lean();
    expect(stored.status).toBe("active");
    expect(stored.sessionVersion).toBe(2);
  });

  it("protects administrators and the acting account", async () => {
    const admin = await User.create({
      name: "Nadia Admin",
      email: "admin@example.com",
      role: "admin",
      status: "active",
    });

    await expect(
      users.setUserStatus(actor, admin._id, "suspended"),
    ).rejects.toThrow("Administrator accounts cannot be changed here.");

    await expect(
      users.setUserStatus(actor, actor._id, "suspended"),
    ).rejects.toThrow("You cannot change your own account status.");
  });

  it("blocks operator reactivation while their branch is inactive", async () => {
    const branch = await makeBranch();
    const operator = await users.createOperator(operatorInput(branch._id));

    await users.setUserStatus(actor, operator._id, "suspended");
    await branches.setBranchActive(branch._id, false);

    await expect(
      users.setUserStatus(actor, operator._id, "active"),
    ).rejects.toThrow(
      "Assign an active branch before reactivating this operator.",
    );

    const stored = await User.findById(operator._id).lean();
    expect(stored.status).toBe("suspended");
  });

  it("deactivates a customer and lets them be reactivated", async () => {
    const customer = await User.create({
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      role: "customer",
      status: "active",
    });

    await users.setUserStatus(actor, customer._id, "deactivated");
    expect((await User.findById(customer._id).lean()).status).toBe(
      "deactivated",
    );

    await users.setUserStatus(actor, customer._id, "active");
    expect((await User.findById(customer._id).lean()).status).toBe("active");
  });

  it("filters users by role, status and search term", async () => {
    await User.create({
      name: "Ayesha Rahman",
      email: "ayesha@example.com",
      role: "customer",
      status: "active",
    });
    await User.create({
      name: "Suspended Customer",
      email: "suspended@example.com",
      role: "customer",
      status: "suspended",
    });

    const branch = await makeBranch();
    await users.createOperator(operatorInput(branch._id));

    const activeCustomers = await users.listUsers({
      role: "customer",
      status: "active",
    });
    expect(activeCustomers.total).toBe(1);
    expect(activeCustomers.users[0].email).toBe("ayesha@example.com");

    const operators = await users.listUsers({ search: "tanvir" });
    expect(operators.total).toBe(1);
    expect(operators.users[0].role).toBe("operator");
  });
});
