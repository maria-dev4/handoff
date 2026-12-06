import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

const gateway = vi.hoisted(() => ({
  createPaymentSession: vi.fn(),
  validateTransaction: vi.fn(),
  sslcommerzConfig: vi.fn(),
}));

vi.mock("@/lib/sslcommerz", () => gateway);

const systemBinary = process.env.MONGOMS_SYSTEM_BINARY;
const shouldRun = Boolean(
  systemBinary || process.env.CI || process.env.RUN_DB_TESTS === "1",
);
const suite = shouldRun ? describe : describe.skip;

const customer = { _id: new mongoose.Types.ObjectId(), role: "customer" };
const otherCustomer = {
  _id: new mongoose.Types.ObjectId(),
  role: "customer",
};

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

function callbackPayload(payment, overrides = {}) {
  return {
    tran_id: payment.tranId,
    val_id: `val-${payment.tranId}`,
    status: "VALID",
    amount: Number(payment.amount).toFixed(2),
    currency: "BDT",
    store_id: "teststore",
    bank_tran_id: "bank-tran-1",
    card_type: "VISA",
    ...overrides,
  };
}

function validationFor(payment, overrides = {}) {
  return {
    status: "VALID",
    tran_id: payment.tranId,
    amount: Number(payment.amount).toFixed(2),
    currency: "BDT",
    store_id: "teststore",
    bank_tran_id: "bank-tran-1",
    card_type: "VISA",
    ...overrides,
  };
}

suite("payment idempotency", () => {
  let mongod;
  let parcels;
  let payments;
  let branches;
  let Parcel;
  let Payment;
  let branchSequence = 0;

  beforeAll(async () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://handoff.test";
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-payment-test");

    const db = await import("@/lib/db");
    parcels = await import("@/services/parcel-service");
    payments = await import("@/services/payment-service");
    branches = await import("@/services/branch-service");
    Parcel = (await import("@/models/Parcel")).default;
    Payment = (await import("@/models/Payment")).default;

    await db.connectDB();
    await Promise.all([Parcel.init(), Payment.init()]);
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(
      collections.map((collection) => collection.deleteMany({})),
    );

    gateway.createPaymentSession.mockReset();
    gateway.createPaymentSession.mockResolvedValue({
      status: "SUCCESS",
      GatewayPageURL: "https://sandbox.sslcommerz.com/pay/session",
      sessionkey: "session-key",
    });
    gateway.validateTransaction.mockReset();
    gateway.sslcommerzConfig.mockReset();
    gateway.sslcommerzConfig.mockReturnValue({
      storeId: "teststore",
      storePassword: "secret",
      sandbox: true,
      baseUrl: "https://sandbox.sslcommerz.com",
    });
    branchSequence = 0;
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  async function makeBranch(overrides = {}) {
    return branches.createBranch({
      name: "Dhaka Central",
      code: "DHK-01",
      division: "Dhaka",
      district: "Dhaka",
      address: "House 1, Road 1, Motijheel",
      phone: "01712345678",
      isActive: true,
      ...overrides,
    });
  }

  async function setupBranches() {
    branchSequence += 1;
    const origin = await makeBranch({
      code: `DHK-${branchSequence}`,
    });
    const destination = await makeBranch({
      name: "Uttara Branch",
      code: `UTR-${branchSequence}`,
      address: "Sector 7, Uttara",
    });
    return { origin, destination };
  }

  async function makeParcel(actor = customer, overrides = {}) {
    const { origin, destination } = await setupBranches();
    return parcels.createParcel(
      actor,
      bookingInput(origin, destination, overrides),
    );
  }

  async function startPayment(parcel) {
    return payments.initiatePayment(customer, parcel._id);
  }

  async function payWithValidation(parcel, overrides = {}) {
    const started = await startPayment(parcel);
    const payment = await Payment.findById(started.paymentId);
    gateway.validateTransaction.mockResolvedValue(
      validationFor(payment, overrides),
    );
    const result = await payments.handlePaymentCallback(
      callbackPayload(payment),
    );
    return { payment, result };
  }

  it("initiates a payment from the stored parcel charge", async () => {
    const parcel = await makeParcel();
    const result = await startPayment(parcel);
    const payment = await Payment.findById(result.paymentId).lean();
    const session = gateway.createPaymentSession.mock.calls[0][0];

    expect(result.gatewayUrl).toBe(
      "https://sandbox.sslcommerz.com/pay/session",
    );
    expect(payment.status).toBe("pending");
    expect(payment.amount).toBe(parcel.charge.total);
    expect(payment.currency).toBe("BDT");
    expect(payment.tranId).toMatch(/^PAY-[A-F0-9]{18}$/);
    expect(payment.rawInit.sessionkey).toBe("session-key");
    expect(session.total_amount).toBe(
      Number(parcel.charge.total).toFixed(2),
    );
    expect(session.currency).toBe("BDT");
    expect(session.value_a).toBe(String(parcel._id));
    expect(session.success_url).toBe(
      "https://handoff.test/api/payments/sslcommerz/success",
    );
    expect(session.ipn_url).toBe(
      "https://handoff.test/api/payments/sslcommerz/ipn",
    );
  });

  it("marks a validated payment as paid exactly once", async () => {
    const parcel = await makeParcel();
    const { payment, result } = await payWithValidation(parcel);

    expect(result.outcome).toBe("paid");
    const paidPayment = await Payment.findById(payment._id).lean();
    const paidParcel = await Parcel.findById(parcel._id).lean();

    expect(paidPayment.status).toBe("paid");
    expect(paidPayment.valId).toBe(`val-${payment.tranId}`);
    expect(paidPayment.bankTranId).toBe("bank-tran-1");
    expect(paidPayment.paidAt).toBeInstanceOf(Date);
    expect(paidParcel.paymentStatus).toBe("paid");
  });

  it("ignores a replayed callback without rewriting state", async () => {
    const parcel = await makeParcel();
    const { payment } = await payWithValidation(parcel);
    const beforePayment = await Payment.findById(payment._id).lean();
    const beforeParcel = await Parcel.findById(parcel._id).lean();

    const replay = await payments.handlePaymentCallback(
      callbackPayload(payment),
    );
    const afterPayment = await Payment.findById(payment._id).lean();
    const afterParcel = await Parcel.findById(parcel._id).lean();

    expect(replay.outcome).toBe("paid");
    expect(afterPayment.status).toBe("paid");
    expect(afterPayment.paidAt.getTime()).toBe(
      beforePayment.paidAt.getTime(),
    );
    expect(afterPayment.updatedAt.getTime()).toBe(
      beforePayment.updatedAt.getTime(),
    );
    expect(afterParcel.paymentStatus).toBe("paid");
    expect(afterParcel.updatedAt.getTime()).toBe(
      beforeParcel.updatedAt.getTime(),
    );
    expect(gateway.validateTransaction).toHaveBeenCalledTimes(1);
  });

  it("rejects a callback whose validated amount was tampered with", async () => {
    const parcel = await makeParcel();
    const { payment, result } = await payWithValidation(parcel, {
      amount: "1.00",
    });
    const stored = await Payment.findById(payment._id).lean();
    const storedParcel = await Parcel.findById(parcel._id).lean();

    expect(result.outcome).toBe("invalid");
    expect(stored.status).toBe("pending");
    expect(stored.valId).toBeNull();
    expect(storedParcel.paymentStatus).toBe("unpaid");
  });

  it("rejects callbacks with the wrong currency or transaction id", async () => {
    const firstParcel = await makeParcel();
    const first = await payWithValidation(firstParcel, { currency: "USD" });

    expect(first.result.outcome).toBe("invalid");
    expect(
      (await Payment.findById(first.payment._id).lean()).status,
    ).toBe("pending");

    const secondParcel = await makeParcel();
    const second = await payWithValidation(secondParcel, {
      tran_id: "PAY-SOMEONE-ELSE",
    });

    expect(second.result.outcome).toBe("invalid");
    expect(
      (await Payment.findById(second.payment._id).lean()).status,
    ).toBe("pending");
    expect(
      (await Parcel.findById(secondParcel._id).lean()).paymentStatus,
    ).toBe("unpaid");
  });

  it("cannot downgrade a paid payment with a failure callback", async () => {
    const parcel = await makeParcel();
    const { payment } = await payWithValidation(parcel);
    const failed = await payments.handlePaymentCallback({
      tran_id: payment.tranId,
      status: "FAILED",
    });
    const stored = await Payment.findById(payment._id).lean();
    const storedParcel = await Parcel.findById(parcel._id).lean();

    expect(failed.outcome).toBe("paid");
    expect(stored.status).toBe("paid");
    expect(storedParcel.paymentStatus).toBe("paid");
  });

  it("keeps a pending attempt on a failed payment so it can be retried", async () => {
    const parcel = await makeParcel();
    const started = await startPayment(parcel);
    const first = await Payment.findById(started.paymentId);

    const failed = await payments.handlePaymentCallback({
      tran_id: first.tranId,
      status: "FAILED",
    });
    const failedPayment = await Payment.findById(first._id).lean();
    const unpaidParcel = await Parcel.findById(parcel._id).lean();

    expect(failed.outcome).toBe("failed");
    expect(failedPayment.status).toBe("failed");
    expect(unpaidParcel.paymentStatus).toBe("unpaid");

    const second = await startPayment(parcel);
    const secondPayment = await Payment.findById(second.paymentId);
    gateway.validateTransaction.mockResolvedValue(
      validationFor(secondPayment),
    );

    const paid = await payments.handlePaymentCallback(
      callbackPayload(secondPayment),
    );
    const paidParcel = await Parcel.findById(parcel._id).lean();

    expect(paid.outcome).toBe("paid");
    expect(paidParcel.paymentStatus).toBe("paid");
    expect(await Payment.countDocuments({ parcel: parcel._id })).toBe(2);
  });

  it("cancels older attempts after a successful payment", async () => {
    const parcel = await makeParcel();
    const first = await startPayment(parcel);
    const second = await startPayment(parcel);
    const secondPayment = await Payment.findById(second.paymentId);

    gateway.validateTransaction.mockResolvedValue(
      validationFor(secondPayment),
    );
    await payments.handlePaymentCallback(callbackPayload(secondPayment));

    const firstPayment = await Payment.findById(first.paymentId).lean();
    const parcelCount = await Parcel.countDocuments({ _id: parcel._id });

    expect(firstPayment.status).toBe("cancelled");
    expect(parcelCount).toBe(1);
    await expect(startPayment(parcel)).rejects.toThrow(
      "This parcel has already been paid.",
    );
  });

  it("blocks a second paid payment for one parcel", async () => {
    const parcel = await makeParcel();
    const { payment } = await payWithValidation(parcel);

    await expect(
      Payment.create({
        parcel: parcel._id,
        customer: customer._id,
        amount: payment.amount,
        currency: "BDT",
        provider: "sslcommerz",
        tranId: "PAY-DUPLICATE",
        status: "paid",
        paidAt: new Date(),
      }),
    ).rejects.toThrow();
  });

  it("leaves the payment pending when validation cannot be reached", async () => {
    const parcel = await makeParcel();
    const started = await startPayment(parcel);
    const payment = await Payment.findById(started.paymentId);

    gateway.validateTransaction.mockRejectedValue(new Error("network down"));

    await expect(
      payments.handlePaymentCallback(callbackPayload(payment)),
    ).rejects.toThrow("network down");

    const stored = await Payment.findById(payment._id).lean();
    const storedParcel = await Parcel.findById(parcel._id).lean();

    expect(stored.status).toBe("pending");
    expect(storedParcel.paymentStatus).toBe("unpaid");
  });

  it("ignores unknown transactions and rejects other customers", async () => {
    const unknown = await payments.handlePaymentCallback({
      tran_id: "PAY-UNKNOWN",
      status: "VALID",
      val_id: "val-unknown",
    });

    expect(unknown.outcome).toBe("ignored");

    const parcel = await makeParcel();
    await expect(
      payments.initiatePayment(otherCustomer, parcel._id),
    ).rejects.toThrow("You can only pay for your own parcels.");
  });
});
