import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
const shouldRun = Boolean(
  systemBinary || process.env.CI || process.env.RUN_DB_TESTS === "1",
);
const suite = shouldRun ? describe : describe.skip;

suite("public tracking lookup", () => {
  let mongod;
  let tracking;
  let AppError;
  let originId;
  let destinationId;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-tracking-lookup-test");

    const db = await import("@/lib/db");
    tracking = await import("@/services/tracking-service");
    AppError = (await import("@/lib/errors")).AppError;

    await db.connectDB();
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(
      collections.map((collection) => collection.deleteMany({})),
    );

    originId = new mongoose.Types.ObjectId();
    destinationId = new mongoose.Types.ObjectId();

    await mongoose.connection.db.collection("branches").insertMany([
      {
        _id: originId,
        name: "Dhaka Central",
        code: "DHK-01",
        division: "Dhaka",
        district: "Dhaka",
      },
      {
        _id: destinationId,
        name: "Chattogram Hub",
        code: "CTG-01",
        division: "Chattogram",
        district: "Chattogram",
      },
    ]);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongod.stop();
  });

  async function insertParcel(trackingId) {
    const parcelId = new mongoose.Types.ObjectId();

    await mongoose.connection.db.collection("parcels").insertOne({
      _id: parcelId,
      trackingId,
      customer: new mongoose.Types.ObjectId(),
      createdBy: new mongoose.Types.ObjectId(),
      originBranch: originId,
      destinationBranch: destinationId,
      currentBranch: originId,
      status: "in_transit",
      estimatedDeliveryDate: new Date("2026-12-20T00:00:00.000Z"),
      createdAt: new Date("2026-12-10T08:00:00.000Z"),
      updatedAt: new Date("2026-12-10T08:00:00.000Z"),
    });

    await mongoose.connection.db.collection("trackingevents").insertOne({
      parcel: parcelId,
      status: "in_transit",
      branch: originId,
      actorRole: "system",
      at: new Date("2026-12-10T10:00:00.000Z"),
    });

    return parcelId;
  }

  it("resolves a generated ID without a prior Branch model import", async () => {
    await insertParcel("BEC-4F8K2M9A");

    const view = await tracking.trackPublicParcel("BEC-4F8K2M9A");

    expect(view.trackingId).toBe("BEC-4F8K2M9A");
    expect(view.status).toBe("in_transit");
    expect(view.origin).toEqual({
      name: "Dhaka Central",
      code: "DHK-01",
      district: "Dhaka",
      division: "Dhaka",
    });
    expect(view.destination.code).toBe("CTG-01");
    expect(view.events).toHaveLength(1);
    expect(view.events[0].branch.code).toBe("DHK-01");
  });

  it("resolves seeded demo IDs", async () => {
    await insertParcel("DEMO00000003");

    const view = await tracking.trackPublicParcel("DEMO00000003");

    expect(view.trackingId).toBe("DEMO00000003");
  });

  it("ignores case and surrounding spaces", async () => {
    await insertParcel("BEC-4F8K2M9A");

    const view = await tracking.trackPublicParcel("  bec-4f8k2m9a  ");

    expect(view.trackingId).toBe("BEC-4F8K2M9A");
  });

  it("returns a friendly not found error for unknown IDs", async () => {
    const error = await tracking
      .trackPublicParcel("BEC-ZZZZZZZZ")
      .then(() => null)
      .catch((caught) => caught);

    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(404);
    expect(error.message).toBe(
      "We couldn't find a parcel with that tracking ID. Check the ID and try again.",
    );
  });
});
