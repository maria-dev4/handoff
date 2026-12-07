import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
const shouldRun = Boolean(
  systemBinary || process.env.CI || process.env.RUN_DB_TESTS === "1",
);
const suite = shouldRun ? describe : describe.skip;

const TOP_LEVEL_KEYS = [
  "trackingId",
  "status",
  "bookedAt",
  "estimatedDeliveryDate",
  "origin",
  "destination",
  "currentBranch",
  "events",
];

const BRANCH_KEYS = ["name", "code", "district", "division"];
const EVENT_KEYS = ["status", "at", "branch"];

function collectKeys(value, keys = new Set()) {
  if (Array.isArray(value)) {
    for (const item of value) {
      collectKeys(item, keys);
    }
    return keys;
  }

  if (value && typeof value === "object" && !(value instanceof Date)) {
    for (const [key, child] of Object.entries(value)) {
      keys.add(key);
      collectKeys(child, keys);
    }
  }

  return keys;
}

function expectBranchShape(branch) {
  expect(Object.keys(branch).sort()).toEqual([...BRANCH_KEYS].sort());
}

async function rejection(promise) {
  return promise.then(
    () => null,
    (error) => error,
  );
}

suite("public tracking privacy", () => {
  let mongod;
  let parcels;
  let tracking;
  let branches;
  let Parcel;
  let AppError;
  let origin;
  let destination;
  let parcel;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-tracking-privacy-test");

    const db = await import("@/lib/db");
    parcels = await import("@/services/parcel-service");
    tracking = await import("@/services/tracking-service");
    branches = await import("@/services/branch-service");
    Parcel = (await import("@/models/Parcel")).default;
    AppError = (await import("@/lib/errors")).AppError;

    await db.connectDB();
    await Parcel.init();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(
      collections.map((collection) => collection.deleteMany({})),
    );

    origin = await branches.createBranch({
      name: "Dhaka Central",
      code: "DHK-01",
      division: "Dhaka",
      district: "Dhaka",
      address: "House 1, Road 1, Motijheel",
      phone: "01712345678",
      isActive: true,
    });
    destination = await branches.createBranch({
      name: "Chattogram Hub",
      code: "CTG-01",
      division: "Chattogram",
      district: "Chattogram",
      address: "Agrabad, Chattogram",
      phone: "01812345678",
      isActive: true,
    });

    parcel = await parcels.createParcel(
      { _id: new mongoose.Types.ObjectId(), role: "customer" },
      {
        originBranch: String(origin._id),
        destinationBranch: String(destination._id),
        receiverName: "Rahim Uddin",
        receiverPhone: "01712345678",
        receiverAddress: "House 12, Road 7, Dhanmondi, Dhaka",
        weightKg: 1.5,
        paymentMethod: "cod",
        productAmount: 2500,
      },
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  it("returns only the documented public fields", async () => {
    const view = await tracking.trackPublicParcel(parcel.trackingId);

    expect(Object.keys(view).sort()).toEqual([...TOP_LEVEL_KEYS].sort());
    expect(view.trackingId).toBe(parcel.trackingId);
    expect(view.origin).not.toBeNull();
    expect(view.destination).not.toBeNull();
    expect(view.events.length).toBeGreaterThan(0);

    expectBranchShape(view.origin);
    expectBranchShape(view.destination);
    expectBranchShape(view.currentBranch);

    for (const event of view.events) {
      expect(Object.keys(event).sort()).toEqual([...EVENT_KEYS].sort());
      expectBranchShape(event.branch);
    }

    const allowedKeys = new Set([
      ...TOP_LEVEL_KEYS,
      ...BRANCH_KEYS,
      ...EVENT_KEYS,
    ]);

    for (const key of collectKeys(view)) {
      expect(allowedKeys.has(key)).toBe(true);
    }
  });

  it("never exposes receiver, payment or staff details", async () => {
    const view = await tracking.trackPublicParcel(parcel.trackingId);
    const serialized = JSON.stringify(view);

    expect(serialized).not.toContain("Rahim Uddin");
    expect(serialized).not.toContain("01712345678");
    expect(serialized).not.toContain("01812345678");
    expect(serialized).not.toContain("House 12");
    expect(serialized).not.toContain("Dhanmondi");
    expect(serialized).not.toContain("Motijheel");
    expect(serialized).not.toContain("Agrabad");
    expect(serialized).not.toContain(String(parcel._id));
    expect(serialized).not.toContain(String(parcel.customer));
    expect(serialized).not.toContain("productAmount");
    expect(serialized).not.toContain("paymentStatus");
  });

  it("looks up a tracking ID regardless of letter case", async () => {
    const view = await tracking.trackPublicParcel(
      parcel.trackingId.toLowerCase(),
    );

    expect(view.trackingId).toBe(parcel.trackingId);
  });

  it("fails unknown tracking IDs with a generic not found error", async () => {
    const error = await rejection(tracking.trackPublicParcel("BEC-ZZZZZZZZ"));

    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(404);
    expect(error.message).toBe(
      "We couldn't find a parcel with that tracking ID. Check the ID and try again.",
    );
  });
});
