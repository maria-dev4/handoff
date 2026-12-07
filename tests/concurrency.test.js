import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
const shouldRun = Boolean(
  systemBinary || process.env.CI || process.env.RUN_DB_TESTS === "1",
);
const suite = shouldRun ? describe : describe.skip;

const customer = { _id: new mongoose.Types.ObjectId(), role: "customer" };

function bookingInput(origin, destination, overrides = {}) {
  return {
    originBranch: String(origin._id),
    destinationBranch: String(destination._id),
    receiverName: "Rahim Uddin",
    receiverPhone: "01712345678",
    receiverAddress: "House 12, Road 7, Dhanmondi, Dhaka",
    weightKg: 0.5,
    paymentMethod: "prepaid",
    productAmount: 0,
    ...overrides,
  };
}

suite("concurrent parcel updates", () => {
  let mongod;
  let transitions;
  let parcels;
  let branches;
  let cod;
  let Parcel;
  let TrackingEvent;
  let CodCollection;
  let AppError;
  let origin;
  let destination;
  let originOperator;
  let destinationOperator;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-concurrency-test");

    const db = await import("@/lib/db");
    transitions = await import("@/services/parcel-transitions");
    parcels = await import("@/services/parcel-service");
    branches = await import("@/services/branch-service");
    cod = await import("@/services/cod-service");
    Parcel = (await import("@/models/Parcel")).default;
    TrackingEvent = (await import("@/models/TrackingEvent")).default;
    CodCollection = (await import("@/models/CodCollection")).default;
    AppError = (await import("@/lib/errors")).AppError;

    await db.connectDB();
    await Promise.all([Parcel.init(), TrackingEvent.init(), CodCollection.init()]);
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

    originOperator = {
      _id: new mongoose.Types.ObjectId(),
      role: "operator",
      branch: origin._id,
    };
    destinationOperator = {
      _id: new mongoose.Types.ObjectId(),
      role: "operator",
      branch: destination._id,
    };
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  async function makeParcel(overrides = {}) {
    return parcels.createParcel(
      customer,
      bookingInput(origin, destination, overrides),
    );
  }

  async function toOutForDelivery(parcel) {
    await transitions.transitionParcel(
      originOperator,
      parcel._id,
      "receive_at_origin",
    );
    await transitions.transitionParcel(originOperator, parcel._id, "dispatch");
    await transitions.transitionParcel(
      destinationOperator,
      parcel._id,
      "receive_incoming",
    );
    await transitions.transitionParcel(
      destinationOperator,
      parcel._id,
      "send_out_for_delivery",
    );

    return Parcel.findById(parcel._id);
  }

  function split(results) {
    return {
      fulfilled: results.filter((result) => result.status === "fulfilled"),
      rejected: results.filter((result) => result.status === "rejected"),
    };
  }

  it("allows exactly one of two simultaneous deliveries", async () => {
    const parcel = await makeParcel();
    await toOutForDelivery(parcel);
    await Parcel.updateOne(
      { _id: parcel._id },
      { $set: { paymentStatus: "paid" } },
    );

    const results = await Promise.allSettled([
      transitions.transitionParcel(destinationOperator, parcel._id, "deliver"),
      transitions.transitionParcel(destinationOperator, parcel._id, "deliver"),
    ]);
    const { fulfilled, rejected } = split(results);

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(AppError);
    expect(rejected[0].reason.status).toBe(409);

    const stored = await Parcel.findById(parcel._id).lean();
    const deliveredEvents = await TrackingEvent.countDocuments({
      parcel: parcel._id,
      status: "delivered",
    });

    expect(stored.status).toBe("delivered");
    expect(deliveredEvents).toBe(1);
  });

  it("allows exactly one of two simultaneous origin receipts", async () => {
    const parcel = await makeParcel();

    const results = await Promise.allSettled([
      transitions.transitionParcel(
        originOperator,
        parcel._id,
        "receive_at_origin",
      ),
      transitions.transitionParcel(
        originOperator,
        parcel._id,
        "receive_at_origin",
      ),
    ]);
    const { fulfilled, rejected } = split(results);

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(AppError);
    expect(rejected[0].reason.status).toBe(409);

    const stored = await Parcel.findById(parcel._id).lean();
    const receivedEvents = await TrackingEvent.countDocuments({
      parcel: parcel._id,
      status: "received_at_origin",
    });

    expect(stored.status).toBe("received_at_origin");
    expect(receivedEvents).toBe(1);
  });

  it("allows exactly one COD cash record and one delivery", async () => {
    const parcel = await makeParcel({
      paymentMethod: "cod",
      productAmount: 250,
    });
    const out = await toOutForDelivery(parcel);
    const due = Number(out.cod.amountDue);

    const cashResults = await Promise.allSettled([
      cod.recordCodCollection(destinationOperator, parcel._id, due),
      cod.recordCodCollection(destinationOperator, parcel._id, due),
    ]);
    const cash = split(cashResults);

    expect(cash.fulfilled).toHaveLength(1);
    expect(cash.rejected).toHaveLength(1);
    expect(cash.rejected[0].reason.status).toBe(409);
    expect(await CodCollection.countDocuments({ parcel: parcel._id })).toBe(1);

    const deliveryResults = await Promise.allSettled([
      transitions.transitionParcel(destinationOperator, parcel._id, "deliver"),
      transitions.transitionParcel(destinationOperator, parcel._id, "deliver"),
    ]);
    const delivery = split(deliveryResults);

    expect(delivery.fulfilled).toHaveLength(1);
    expect(delivery.rejected).toHaveLength(1);
    expect(delivery.rejected[0].reason.status).toBe(409);

    const stored = await Parcel.findById(parcel._id).lean();

    expect(stored.status).toBe("delivered");
    expect(
      await TrackingEvent.countDocuments({
        parcel: parcel._id,
        status: "delivered",
      }),
    ).toBe(1);
  });
});
