import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { calculateCharge } from "@/config/pricing";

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
const admin = { _id: new mongoose.Types.ObjectId(), role: "admin" };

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

suite("parcel services", () => {
  let mongod;
  let parcels;
  let branches;
  let Parcel;
  let TrackingEvent;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create(
      systemBinary ? { binary: { systemBinary } } : undefined,
    );
    process.env.MONGODB_URI = mongod.getUri("handoff-parcel-test");

    const db = await import("@/lib/db");
    parcels = await import("@/services/parcel-service");
    branches = await import("@/services/branch-service");
    Parcel = (await import("@/models/Parcel")).default;
    TrackingEvent = (await import("@/models/TrackingEvent")).default;

    await db.connectDB();
    await Promise.all([Parcel.init(), TrackingEvent.init()]);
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
    const origin = await makeBranch();
    const destination = await makeBranch({
      name: "Uttara Branch",
      code: "DHK-UTR",
      address: "Sector 7, Uttara",
    });
    return { origin, destination };
  }

  it("books a parcel with a server-side charge snapshot and tracking event", async () => {
    const { origin, destination } = await setupBranches();
    const parcel = await parcels.createParcel(
      customer,
      bookingInput(origin, destination),
    );
    const expected = calculateCharge({
      originDistrict: origin.district,
      destinationDistrict: destination.district,
      weightKg: 0.5,
    });

    expect(parcel.trackingId).toMatch(/^BEC-[A-HJ-NP-Z2-9]{8}$/);
    expect(parcel.status).toBe("booked");
    expect(parcel.paymentStatus).toBe("unpaid");
    expect(parcel.charge.base).toBe(expected.base);
    expect(parcel.charge.billableKg).toBe(expected.billableKg);
    expect(parcel.charge.total).toBe(expected.total);
    expect(String(parcel.currentBranch)).toBe(String(origin._id));
    expect(String(parcel.customer)).toBe(String(customer._id));

    const events = await TrackingEvent.find({ parcel: parcel._id }).lean();
    expect(events).toHaveLength(1);
    expect(events[0].status).toBe("booked");
    expect(String(events[0].branch)).toBe(String(origin._id));
  });

  it("rejects inactive branches", async () => {
    const { origin, destination } = await setupBranches();
    const inactive = await makeBranch({
      name: "Closed Branch",
      code: "DHK-CLS",
      isActive: false,
    });

    await expect(
      parcels.createParcel(
        customer,
        bookingInput(inactive, destination),
      ),
    ).rejects.toThrow("The origin branch is no longer available.");

    await expect(
      parcels.createParcel(customer, bookingInput(origin, inactive)),
    ).rejects.toThrow("The destination branch is no longer available.");
  });

  it("never trusts a client-supplied charge", async () => {
    const { origin, destination } = await setupBranches();
    const expected = calculateCharge({
      originDistrict: origin.district,
      destinationDistrict: destination.district,
      weightKg: 2.1,
    });

    const parcel = await parcels.createParcel(
      customer,
      bookingInput(origin, destination, {
        weightKg: 2.1,
        charge: { base: 1, billableKg: 1, extraKg: 0, extraCharge: 0, total: 1 },
      }),
    );

    expect(parcel.charge.base).toBe(expected.base);
    expect(parcel.charge.total).toBe(expected.total);
  });

  it("records COD product amount and cash due", async () => {
    const { origin, destination } = await setupBranches();
    const parcel = await parcels.createParcel(
      customer,
      bookingInput(origin, destination, {
        weightKg: 1.2,
        paymentMethod: "cod",
        productAmount: 500,
      }),
    );

    expect(parcel.paymentStatus).toBe("na");
    expect(parcel.productAmount).toBe(500);
    expect(parcel.charge.total).toBe(80);
    expect(parcel.cod.amountDue).toBe(580);
    expect(parcel.cod.collected).toBe(0);
  });

  it("generates unique tracking IDs under concurrent bookings", async () => {
    const { origin, destination } = await setupBranches();
    const created = await Promise.all(
      Array.from({ length: 10 }, () =>
        parcels.createParcel(customer, bookingInput(origin, destination)),
      ),
    );
    const ids = new Set(created.map((parcel) => parcel.trackingId));
    expect(ids.size).toBe(created.length);
  });

  it("scopes lists to the customer and supports search and status filters", async () => {
    const { origin, destination } = await setupBranches();
    const first = await parcels.createParcel(
      customer,
      bookingInput(origin, destination),
    );
    const second = await parcels.createParcel(
      customer,
      bookingInput(origin, destination, {
        receiverName: "Nadia Akter",
        receiverPhone: "01812345678",
      }),
    );
    await parcels.createParcel(
      otherCustomer,
      bookingInput(origin, destination),
    );

    const own = await parcels.listParcels(customer);
    expect(own.total).toBe(2);
    expect(own.parcels.map((parcel) => parcel.trackingId).sort()).toEqual(
      [first.trackingId, second.trackingId].sort(),
    );

    const searched = await parcels.listParcels(customer, {
      search: first.trackingId,
    });
    expect(searched.total).toBe(1);
    expect(searched.parcels[0].trackingId).toBe(first.trackingId);

    const byReceiver = await parcels.listParcels(customer, {
      search: "nadia",
    });
    expect(byReceiver.total).toBe(1);
    expect(byReceiver.parcels[0].receiver.name).toBe("Nadia Akter");

    await parcels.cancelParcel(customer, first._id);
    const cancelled = await parcels.listParcels(customer, {
      status: "cancelled",
    });
    expect(cancelled.total).toBe(1);
    expect(cancelled.parcels[0].trackingId).toBe(first.trackingId);
  });

  it("paginates customer parcels ten per page", async () => {
    const { origin, destination } = await setupBranches();
    await Promise.all(
      Array.from({ length: 11 }, () =>
        parcels.createParcel(customer, bookingInput(origin, destination)),
      ),
    );

    const first = await parcels.listParcels(customer, { page: 1 });
    const second = await parcels.listParcels(customer, { page: 2 });

    expect(first.total).toBe(11);
    expect(first.page).toBe(1);
    expect(first.pages).toBe(2);
    expect(first.parcels).toHaveLength(10);
    expect(second.page).toBe(2);
    expect(second.parcels).toHaveLength(1);
  });

  it("lets customers cancel before the origin receives the parcel", async () => {
    const { origin, destination } = await setupBranches();
    const parcel = await parcels.createParcel(
      customer,
      bookingInput(origin, destination),
    );

    const cancelled = await parcels.cancelParcel(customer, parcel._id);

    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.cancelledAt).toBeInstanceOf(Date);
    expect(String(cancelled.cancelledBy)).toBe(String(customer._id));

    const events = await TrackingEvent.find({ parcel: parcel._id })
      .sort({ at: 1 })
      .lean();
    expect(events).toHaveLength(2);
    expect(events[1].status).toBe("cancelled");

    await expect(
      parcels.cancelParcel(customer, parcel._id),
    ).rejects.toThrow();
  });

  it("closes customer cancellation once received and lets admins cancel", async () => {
    const { origin, destination } = await setupBranches();
    const parcel = await parcels.createParcel(
      customer,
      bookingInput(origin, destination),
    );

    await Parcel.updateOne(
      { _id: parcel._id },
      { $set: { status: "received_at_origin" } },
    );

    await expect(
      parcels.cancelParcel(customer, parcel._id),
    ).rejects.toThrow();

    const cancelled = await parcels.cancelParcel(admin, parcel._id);
    expect(cancelled.status).toBe("cancelled");
    expect(cancelled.refundPending).toBe(false);
  });

  it("flags a paid parcel for refund visibility when cancelled", async () => {
    const { origin, destination } = await setupBranches();
    const parcel = await parcels.createParcel(
      customer,
      bookingInput(origin, destination),
    );

    await Parcel.updateOne(
      { _id: parcel._id },
      { $set: { paymentStatus: "paid" } },
    );

    const cancelled = await parcels.cancelParcel(admin, parcel._id);
    expect(cancelled.refundPending).toBe(true);
  });

  it("keeps tracking events append-only", async () => {
    const { origin, destination } = await setupBranches();
    const parcel = await parcels.createParcel(
      customer,
      bookingInput(origin, destination),
    );

    await expect(
      TrackingEvent.updateOne(
        { parcel: parcel._id },
        { $set: { note: "changed" } },
      ),
    ).rejects.toThrow("append-only");

    await expect(
      TrackingEvent.deleteMany({ parcel: parcel._id }),
    ).rejects.toThrow("append-only");
  });
});
