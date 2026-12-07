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

suite("parcel transitions", () => {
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
  let unrelated;
  let originOperator;
  let destinationOperator;
  let unrelatedOperator;
  let admin;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-transition-test");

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
    admin = { _id: new mongoose.Types.ObjectId(), role: "admin" };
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

  async function toOutForDelivery(parcel, overrides = {}) {
    const sameBranch =
      String(parcel.originBranch) === String(parcel.destinationBranch);

    await transitions.transitionParcel(
      originOperator,
      parcel._id,
      "receive_at_origin",
    );

    if (sameBranch) {
      await transitions.transitionParcel(
        originOperator,
        parcel._id,
        "dispatch_local",
      );
    } else {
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
    }

    if (Object.keys(overrides).length > 0) {
      await Parcel.updateOne({ _id: parcel._id }, { $set: overrides });
    }

    return Parcel.findById(parcel._id);
  }

  it("receives a booked parcel only at the origin branch", async () => {
    const parcel = await makeParcel();

    const wrongBranch = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        parcel._id,
        "receive_at_origin",
      ),
    );

    expect(wrongBranch).toBeInstanceOf(AppError);
    expect(wrongBranch.status).toBe(403);
    expect(wrongBranch.message).toContain("pickup branch");

    const received = await transitions.transitionParcel(
      originOperator,
      parcel._id,
      "receive_at_origin",
    );

    expect(received.status).toBe("received_at_origin");
    expect(String(received.currentBranch)).toBe(String(origin._id));

    const events = await TrackingEvent.find({ parcel: parcel._id })
      .sort({ at: 1 })
      .lean();

    expect(events).toHaveLength(2);
    expect(events[1].status).toBe("received_at_origin");
    expect(String(events[1].branch)).toBe(String(origin._id));
  });

  it("dispatches from the origin branch only", async () => {
    const parcel = await makeParcel();
    await transitions.transitionParcel(
      originOperator,
      parcel._id,
      "receive_at_origin",
    );

    const wrongBranch = await rejection(
      transitions.transitionParcel(destinationOperator, parcel._id, "dispatch"),
    );

    expect(wrongBranch).toBeInstanceOf(AppError);
    expect(wrongBranch.status).toBe(403);

    const dispatched = await transitions.transitionParcel(
      originOperator,
      parcel._id,
      "dispatch",
    );

    expect(dispatched.status).toBe("in_transit");
    expect(dispatched.currentBranch).toBeNull();
  });

  it("uses dispatch_local only when origin and destination match", async () => {
    const sameBranchParcel = await parcels.createParcel(
      customer,
      bookingInput(origin, origin),
    );
    await transitions.transitionParcel(
      originOperator,
      sameBranchParcel._id,
      "receive_at_origin",
    );

    const wrongDispatch = await rejection(
      transitions.transitionParcel(
        originOperator,
        sameBranchParcel._id,
        "dispatch",
      ),
    );

    expect(wrongDispatch).toBeInstanceOf(AppError);
    expect(wrongDispatch.status).toBe(409);

    const local = await transitions.transitionParcel(
      originOperator,
      sameBranchParcel._id,
      "dispatch_local",
    );

    expect(local.status).toBe("out_for_delivery");

    const crossBranchParcel = await makeParcel();
    await transitions.transitionParcel(
      originOperator,
      crossBranchParcel._id,
      "receive_at_origin",
    );

    const wrongLocal = await rejection(
      transitions.transitionParcel(
        originOperator,
        crossBranchParcel._id,
        "dispatch_local",
      ),
    );

    expect(wrongLocal).toBeInstanceOf(AppError);
    expect(wrongLocal.status).toBe(409);
  });

  it("receives incoming parcels only at the destination branch", async () => {
    const parcel = await makeParcel();
    await transitions.transitionParcel(
      originOperator,
      parcel._id,
      "receive_at_origin",
    );
    await transitions.transitionParcel(originOperator, parcel._id, "dispatch");

    const wrongBranch = await rejection(
      transitions.transitionParcel(
        originOperator,
        parcel._id,
        "receive_incoming",
      ),
    );

    expect(wrongBranch).toBeInstanceOf(AppError);
    expect(wrongBranch.status).toBe(403);

    const received = await transitions.transitionParcel(
      destinationOperator,
      parcel._id,
      "receive_incoming",
    );

    expect(received.status).toBe("received_at_destination");
    expect(String(received.currentBranch)).toBe(String(destination._id));
  });

  it("sends parcels out for delivery from the destination branch", async () => {
    const parcel = await makeParcel();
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

    const wrongBranch = await rejection(
      transitions.transitionParcel(
        originOperator,
        parcel._id,
        "send_out_for_delivery",
      ),
    );

    expect(wrongBranch).toBeInstanceOf(AppError);
    expect(wrongBranch.status).toBe(403);

    const out = await transitions.transitionParcel(
      destinationOperator,
      parcel._id,
      "send_out_for_delivery",
    );

    expect(out.status).toBe("out_for_delivery");
  });

  it("blocks prepaid delivery until the charge is paid", async () => {
    const parcel = await makeParcel();
    await toOutForDelivery(parcel);

    const unpaid = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        parcel._id,
        "deliver",
      ),
    );

    expect(unpaid).toBeInstanceOf(AppError);
    expect(unpaid.status).toBe(409);
    expect(unpaid.message).toContain("prepaid");

    await Parcel.updateOne(
      { _id: parcel._id },
      { $set: { paymentStatus: "paid" } },
    );

    const delivered = await transitions.transitionParcel(
      destinationOperator,
      parcel._id,
      "deliver",
    );

    expect(delivered.status).toBe("delivered");
    expect(delivered.deliveredAt).toBeInstanceOf(Date);
  });

  it("blocks COD delivery until cash is recorded and covers the amount due", async () => {
    const parcel = await makeParcel({
      paymentMethod: "cod",
      productAmount: 500,
    });
    const out = await toOutForDelivery(parcel);
    const due = Number(out.cod.amountDue);

    expect(due).toBe(Number(out.charge.total) + 500);

    const noCash = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        parcel._id,
        "deliver",
      ),
    );

    expect(noCash).toBeInstanceOf(AppError);
    expect(noCash.status).toBe(409);
    expect(noCash.message).toContain("cash");

    const wrongBranch = await rejection(
      cod.recordCodCollection(originOperator, parcel._id, due),
    );

    expect(wrongBranch).toBeInstanceOf(AppError);
    expect(wrongBranch.status).toBe(403);

    const short = await rejection(
      cod.recordCodCollection(destinationOperator, parcel._id, due - 1),
    );

    expect(short).toBeInstanceOf(AppError);
    expect(short.status).toBe(422);

    const recorded = await cod.recordCodCollection(
      destinationOperator,
      parcel._id,
      due,
    );

    expect(recorded.cod.collected).toBe(due);
    expect(recorded.cod.collectedAt).toBeInstanceOf(Date);
    expect(await CodCollection.countDocuments({ parcel: parcel._id })).toBe(1);

    const delivered = await transitions.transitionParcel(
      destinationOperator,
      parcel._id,
      "deliver",
    );

    expect(delivered.status).toBe("delivered");
  });

  it("requires a failure reason and allows retrying a failed delivery", async () => {
    const parcel = await makeParcel();
    await toOutForDelivery(parcel);

    const noReason = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        parcel._id,
        "fail",
        {},
      ),
    );

    expect(noReason).toBeInstanceOf(AppError);
    expect(noReason.status).toBe(422);

    const otherWithoutNote = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        parcel._id,
        "fail",
        { reason: "other" },
      ),
    );

    expect(otherWithoutNote).toBeInstanceOf(AppError);
    expect(otherWithoutNote.status).toBe(422);

    const failed = await transitions.transitionParcel(
      destinationOperator,
      parcel._id,
      "fail",
      { reason: "recipient_unavailable" },
    );

    expect(failed.status).toBe("failed");
    expect(failed.failure.reason).toBe("recipient_unavailable");

    const wrongBranch = await rejection(
      transitions.transitionParcel(originOperator, parcel._id, "retry"),
    );

    expect(wrongBranch).toBeInstanceOf(AppError);
    expect(wrongBranch.status).toBe(403);

    const retried = await transitions.transitionParcel(
      destinationOperator,
      parcel._id,
      "retry",
    );

    expect(retried.status).toBe("out_for_delivery");
    expect(retried.failure).toBeNull();

    const secondRetry = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        parcel._id,
        "retry",
      ),
    );

    expect(secondRetry).toBeInstanceOf(AppError);
    expect(secondRetry.status).toBe(409);
  });

  it("rejects stale and terminal transitions", async () => {
    const booked = await makeParcel();

    const wrongStatus = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        booked._id,
        "deliver",
      ),
    );

    expect(wrongStatus).toBeInstanceOf(AppError);
    expect(wrongStatus.status).toBe(409);

    const deliveredParcel = await makeParcel();
    await toOutForDelivery(deliveredParcel, { paymentStatus: "paid" });
    await transitions.transitionParcel(
      destinationOperator,
      deliveredParcel._id,
      "deliver",
    );

    const afterDelivery = await rejection(
      transitions.transitionParcel(
        destinationOperator,
        deliveredParcel._id,
        "retry",
      ),
    );

    expect(afterDelivery).toBeInstanceOf(AppError);
    expect(afterDelivery.status).toBe(409);

    const cancelledParcel = await makeParcel();
    await parcels.cancelParcel(customer, cancelledParcel._id);

    const afterCancel = await rejection(
      transitions.transitionParcel(
        originOperator,
        cancelledParcel._id,
        "receive_at_origin",
      ),
    );

    expect(afterCancel).toBeInstanceOf(AppError);
    expect(afterCancel.status).toBe(409);
  });

  it("lets an admin transition a parcel without a branch", async () => {
    const parcel = await makeParcel();

    const received = await transitions.transitionParcel(
      admin,
      parcel._id,
      "receive_at_origin",
    );

    expect(received.status).toBe("received_at_origin");
  });

  it("exposes only actions that pass the role, branch and payment guards", async () => {
    const parcel = await makeParcel();
    const booked = await Parcel.findById(parcel._id).populate(
      "originBranch destinationBranch",
    );

    expect(
      transitions
        .availableTransitions(originOperator, booked)
        .map((action) => action.action),
    ).toEqual(["receive_at_origin"]);
    expect(transitions.availableTransitions(destinationOperator, booked)).toEqual(
      [],
    );
    expect(transitions.availableTransitions(unrelatedOperator, booked)).toEqual(
      [],
    );

    const out = await toOutForDelivery(parcel);

    expect(
      transitions
        .availableTransitions(destinationOperator, out)
        .map((action) => action.action),
    ).toEqual(["fail"]);

    await Parcel.updateOne(
      { _id: parcel._id },
      { $set: { paymentStatus: "paid" } },
    );
    const paid = await Parcel.findById(parcel._id);

    expect(
      transitions
        .availableTransitions(destinationOperator, paid)
        .map((action) => action.action),
    ).toEqual(["deliver", "fail"]);
  });
});
