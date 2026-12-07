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

async function rejection(promise) {
  return promise.then(
    () => null,
    (error) => error,
  );
}

suite("operator branch scoping", () => {
  let mongod;
  let transitions;
  let parcels;
  let branches;
  let operators;
  let cod;
  let Parcel;
  let AppError;
  let origin;
  let destination;
  let unrelated;
  let originOperator;
  let destinationOperator;
  let unrelatedOperator;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-branch-scope-test");

    const db = await import("@/lib/db");
    transitions = await import("@/services/parcel-transitions");
    parcels = await import("@/services/parcel-service");
    branches = await import("@/services/branch-service");
    operators = await import("@/services/operator-service");
    cod = await import("@/services/cod-service");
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
    unrelated = await branches.createBranch({
      name: "Sylhet Branch",
      code: "SYL-01",
      division: "Sylhet",
      district: "Sylhet",
      address: "Zindabazar, Sylhet",
      phone: "01912345678",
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
    unrelatedOperator = {
      _id: new mongoose.Types.ObjectId(),
      role: "operator",
      branch: unrelated._id,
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

  it("lists only parcels connected to the operator's branch", async () => {
    const parcel = await makeParcel();

    const atOrigin = await operators.listOperatorParcels(originOperator, {
      tab: "at_branch",
    });
    const atDestination = await operators.listOperatorParcels(
      destinationOperator,
      { tab: "at_branch" },
    );
    const atUnrelated = await operators.listOperatorParcels(unrelatedOperator, {
      tab: "at_branch",
    });

    expect(atOrigin.parcels.map((item) => String(item._id))).toEqual([
      String(parcel._id),
    ]);
    expect(atDestination.parcels).toEqual([]);
    expect(atUnrelated.parcels).toEqual([]);

    const destined = await operators.listOperatorParcels(destinationOperator, {
      tab: "destined_here",
    });
    const bookedHere = await operators.listOperatorParcels(originOperator, {
      tab: "booked_here",
    });

    expect(destined.parcels).toHaveLength(1);
    expect(bookedHere.parcels).toHaveLength(1);
    expect(
      (
        await operators.listOperatorParcels(originOperator, {
          tab: "destined_here",
        })
      ).parcels,
    ).toEqual([]);
  });

  it("shows incoming parcels only at the destination branch", async () => {
    const parcel = await makeParcel();
    await transitions.transitionParcel(
      originOperator,
      parcel._id,
      "receive_at_origin",
    );
    await transitions.transitionParcel(originOperator, parcel._id, "dispatch");

    const incoming = await operators.listOperatorParcels(destinationOperator, {
      tab: "incoming",
    });
    const originIncoming = await operators.listOperatorParcels(originOperator, {
      tab: "incoming",
    });

    expect(incoming.parcels).toHaveLength(1);
    expect(originIncoming.parcels).toEqual([]);
  });

  it("blocks reads from operators outside the parcel route", async () => {
    const parcel = await makeParcel();

    const originRead = await rejection(
      parcels.getParcelForActor(originOperator, parcel._id),
    );
    const destinationRead = await rejection(
      parcels.getParcelForActor(destinationOperator, parcel._id),
    );
    const unrelatedRead = await rejection(
      parcels.getParcelForActor(unrelatedOperator, parcel._id),
    );

    expect(originRead).toBeNull();
    expect(destinationRead).toBeNull();
    expect(unrelatedRead).toBeInstanceOf(AppError);
    expect(unrelatedRead.status).toBe(403);
  });

  it("blocks transitions from connected but wrong branches and unrelated branches", async () => {
    const parcel = await makeParcel();

    const wrongBranch = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        parcel._id,
        "receive_at_origin",
      ),
    );
    const unrelatedBranch = await rejection(
      transitions.transitionParcel(
        unrelatedOperator,
        parcel._id,
        "receive_at_origin",
      ),
    );

    expect(wrongBranch).toBeInstanceOf(AppError);
    expect(wrongBranch.status).toBe(403);
    expect(unrelatedBranch).toBeInstanceOf(AppError);
    expect(unrelatedBranch.status).toBe(403);

    const received = await transitions.transitionParcel(
      originOperator,
      parcel._id,
      "receive_at_origin",
    );

    expect(received.status).toBe("received_at_origin");
  });

  it("lets only the destination branch record COD cash", async () => {
    const parcel = await makeParcel({
      paymentMethod: "cod",
      productAmount: 100,
    });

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

    const out = await Parcel.findById(parcel._id);
    const due = Number(out.cod.amountDue);

    const originAttempt = await rejection(
      cod.recordCodCollection(originOperator, parcel._id, due),
    );
    const unrelatedAttempt = await rejection(
      cod.recordCodCollection(unrelatedOperator, parcel._id, due),
    );

    expect(originAttempt).toBeInstanceOf(AppError);
    expect(originAttempt.status).toBe(403);
    expect(unrelatedAttempt).toBeInstanceOf(AppError);
    expect(unrelatedAttempt.status).toBe(403);

    const recorded = await cod.recordCodCollection(
      destinationOperator,
      parcel._id,
      due,
    );

    expect(recorded.cod.collected).toBe(due);
  });
});
