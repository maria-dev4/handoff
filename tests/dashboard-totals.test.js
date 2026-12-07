import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
const shouldRun = Boolean(
  systemBinary || process.env.CI || process.env.RUN_DB_TESTS === "1",
);
const suite = shouldRun ? describe : describe.skip;

suite("dashboard totals and branch scoping", () => {
  let mongod;
  let dashboard;
  let operators;
  let branches;
  let User;
  let Parcel;
  let Payment;
  let CodCollection;
  let TrackingEvent;
  let admin;
  let customerUser;
  let otherCustomer;
  let operatorUser;
  let otherOperatorUser;
  let origin;
  let destination;
  let unrelated;
  let sequence = 0;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-dashboard-test");

    const db = await import("@/lib/db");
    dashboard = await import("@/services/dashboard-service");
    operators = await import("@/services/operator-service");
    branches = await import("@/services/branch-service");
    User = (await import("@/models/User")).default;
    Parcel = (await import("@/models/Parcel")).default;
    Payment = (await import("@/models/Payment")).default;
    CodCollection = (await import("@/models/CodCollection")).default;
    TrackingEvent = (await import("@/models/TrackingEvent")).default;

    await db.connectDB();
    await Promise.all([
      User.init(),
      Parcel.init(),
      Payment.init(),
      CodCollection.init(),
      TrackingEvent.init(),
    ]);
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(
      collections.map((collection) => collection.deleteMany({})),
    );

    sequence = 0;
    admin = {
      _id: new mongoose.Types.ObjectId(),
      role: "admin",
      name: "Admin User",
    };
    customerUser = await User.create({
      name: "Customer One",
      email: "customer1@handoff.test",
      role: "customer",
      status: "active",
    });
    otherCustomer = await User.create({
      name: "Customer Two",
      email: "customer2@handoff.test",
      role: "customer",
      status: "active",
    });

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

    operatorUser = await User.create({
      name: "Origin Operator",
      email: "operator1@handoff.test",
      role: "operator",
      status: "active",
      branch: origin._id,
    });
    otherOperatorUser = await User.create({
      name: "Destination Operator",
      email: "operator2@handoff.test",
      role: "operator",
      status: "active",
      branch: destination._id,
    });
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  function charge(total) {
    return {
      base: total,
      billableKg: 1,
      extraKg: 0,
      extraCharge: 0,
      total,
    };
  }

  async function makeParcel(overrides = {}) {
    sequence += 1;
    return Parcel.create({
      trackingId: `BEC-TEST${String(sequence).padStart(4, "0")}`,
      customer: customerUser._id,
      createdBy: customerUser._id,
      originBranch: origin._id,
      destinationBranch: destination._id,
      currentBranch: origin._id,
      receiver: {
        name: "Rahim Uddin",
        phone: "01712345678",
        address: "House 12, Road 7, Dhanmondi, Dhaka",
      },
      weightKg: 1,
      paymentMethod: "prepaid",
      paymentStatus: "unpaid",
      productAmount: 0,
      charge: charge(60),
      status: "booked",
      estimatedDeliveryDate: new Date(),
      cod: { amountDue: 0, collected: 0 },
      ...overrides,
    });
  }

  async function makePayment(parcel, overrides = {}) {
    sequence += 1;
    return Payment.create({
      parcel: parcel._id,
      customer: parcel.customer,
      amount: parcel.charge.total,
      currency: "BDT",
      provider: "sslcommerz",
      tranId: `PAY-TEST${String(sequence).padStart(4, "0")}`,
      status: "paid",
      paidAt: new Date(),
      ...overrides,
    });
  }

  it("aggregates every admin total from the database", async () => {
    const pendingPrepaid = await makeParcel({
      status: "booked",
      paymentStatus: "unpaid",
      charge: charge(60),
    });
    const inTransit = await makeParcel({
      status: "in_transit",
      paymentStatus: "paid",
      charge: charge(120),
    });
    const codDelivered = await makeParcel({
      paymentMethod: "cod",
      paymentStatus: "na",
      status: "delivered",
      deliveredAt: new Date(),
      productAmount: 50,
      charge: charge(120),
      cod: {
        amountDue: 170,
        collected: 170,
        collectedAt: new Date(),
      },
    });
    const codFailed = await makeParcel({
      paymentMethod: "cod",
      paymentStatus: "na",
      status: "failed",
      charge: charge(120),
      cod: { amountDue: 120, collected: 0 },
    });
    const prepaidDelivered = await makeParcel({
      status: "delivered",
      deliveredAt: new Date(),
      paymentStatus: "paid",
      charge: charge(60),
    });
    await makeParcel({
      status: "cancelled",
      paymentStatus: "unpaid",
      charge: charge(60),
    });

    await makePayment(inTransit, { amount: 120, status: "paid" });
    await makePayment(prepaidDelivered, { amount: 60, status: "paid" });
    await makePayment(pendingPrepaid, {
      amount: 60,
      status: "pending",
      paidAt: null,
    });
    await makePayment(codFailed, {
      amount: 120,
      status: "failed",
      paidAt: null,
    });

    const totals = await dashboard.getAdminOverview(admin);

    expect(totals.customers).toBe(2);
    expect(totals.operators).toBe(2);
    expect(totals.branches).toBe(3);
    expect(totals.parcels).toBe(6);
    expect(totals.inTransit).toBe(1);
    expect(totals.delivered).toBe(2);
    expect(totals.failed).toBe(1);
    expect(totals.prepaidRevenue).toBe(180);
    expect(totals.pendingPrepaid).toBe(60);
    expect(totals.pendingPrepaidCount).toBe(1);
    expect(totals.codCollected).toBe(170);
  });

  it("limits operator counts and COD totals to the assigned branch", async () => {
    const atOrigin = await makeParcel({
      status: "received_at_origin",
      paymentStatus: "paid",
      currentBranch: origin._id,
    });
    const arriving = await makeParcel({
      status: "in_transit",
      paymentStatus: "paid",
      currentBranch: null,
    });
    const outForDelivery = await makeParcel({
      status: "out_for_delivery",
      paymentStatus: "paid",
      currentBranch: destination._id,
    });
    const delivered = await makeParcel({
      paymentMethod: "cod",
      paymentStatus: "na",
      status: "delivered",
      deliveredAt: new Date(),
      currentBranch: destination._id,
      cod: {
        amountDue: 200,
        collected: 200,
        collectedAt: new Date(),
      },
    });
    const failed = await makeParcel({
      status: "failed",
      paymentStatus: "paid",
      currentBranch: destination._id,
    });
    const deliveredToDestination = await makeParcel({
      paymentMethod: "cod",
      paymentStatus: "na",
      status: "delivered",
      deliveredAt: new Date(),
      currentBranch: destination._id,
      cod: {
        amountDue: 100,
        collected: 100,
        collectedAt: new Date(),
      },
    });
    await makeParcel({
      originBranch: unrelated._id,
      destinationBranch: unrelated._id,
      status: "in_transit",
      paymentStatus: "paid",
      currentBranch: null,
    });

    await TrackingEvent.create({
      parcel: atOrigin._id,
      status: "received_at_origin",
      branch: origin._id,
      actor: operatorUser._id,
      actorRole: "operator",
      note: "",
      at: new Date(),
    });
    await TrackingEvent.create({
      parcel: arriving._id,
      status: "received_at_destination",
      branch: destination._id,
      actor: otherOperatorUser._id,
      actorRole: "operator",
      note: "",
      at: new Date(),
    });
    await TrackingEvent.create({
      parcel: atOrigin._id,
      status: "received_at_origin",
      branch: origin._id,
      actor: operatorUser._id,
      actorRole: "operator",
      note: "",
      at: new Date(Date.now() - 24 * 60 * 60 * 1000),
    });

    await CodCollection.create({
      parcel: delivered._id,
      branch: destination._id,
      operator: otherOperatorUser._id,
      amountDue: 200,
      amountCollected: 200,
      at: new Date(),
    });
    await CodCollection.create({
      parcel: deliveredToDestination._id,
      branch: destination._id,
      operator: otherOperatorUser._id,
      amountDue: 100,
      amountCollected: 100,
      at: new Date(),
    });

    const originView = await operators.getOperatorOverview({
      _id: operatorUser._id,
      role: "operator",
      branch: origin._id,
    });

    expect(originView.received).toBe(1);
    expect(originView.readyToSend).toBe(1);
    expect(originView.arriving).toBe(0);
    expect(originView.outForDelivery).toBe(0);
    expect(originView.delivered).toBe(0);
    expect(originView.failed).toBe(0);
    expect(originView.codCollected).toBe(0);

    const destinationView = await operators.getOperatorOverview({
      _id: otherOperatorUser._id,
      role: "operator",
      branch: destination._id,
    });

    expect(destinationView.received).toBe(1);
    expect(destinationView.readyToSend).toBe(0);
    expect(destinationView.arriving).toBe(1);
    expect(destinationView.outForDelivery).toBe(1);
    expect(destinationView.delivered).toBe(2);
    expect(destinationView.failed).toBe(1);
    expect(destinationView.codCollected).toBe(300);

    const unrelatedView = await operators.getOperatorOverview({
      _id: new mongoose.Types.ObjectId(),
      role: "operator",
      branch: unrelated._id,
    });

    expect(unrelatedView.received).toBe(0);
    expect(unrelatedView.readyToSend).toBe(0);
    expect(unrelatedView.arriving).toBe(1);
    expect(unrelatedView.delivered).toBe(0);
    expect(unrelatedView.codCollected).toBe(0);
  });
});
