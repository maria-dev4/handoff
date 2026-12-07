import { calculateCharge, estimateDeliveryDate } from "@/config/pricing";
import { PARCEL_STATUSES } from "@/config/statuses";
import { connectDB } from "@/lib/db";
import { AppError, conflict, isDuplicateKey, notFound } from "@/lib/errors";
import { pageMeta } from "@/lib/pagination";
import { authorize, parcelScope } from "@/lib/policy";
import { searchFilter } from "@/lib/search";
import { generateTrackingId } from "@/lib/tracking-id";
import "@/models/User";
import Branch from "@/models/Branch";
import Parcel from "@/models/Parcel";
import TrackingEvent from "@/models/TrackingEvent";

const MAX_ID_ATTEMPTS = 5;

function isObjectId(value) {
  return /^[a-f0-9]{24}$/i.test(String(value || ""));
}

function branchUnavailable(role) {
  return new AppError(
    `The ${role} branch is no longer available. Choose another active branch.`,
    422,
    `${role}_branch_inactive`,
  );
}

async function loadActiveBranches(originId, destinationId) {
  if (!isObjectId(originId)) {
    throw branchUnavailable("origin");
  }
  if (!isObjectId(destinationId)) {
    throw branchUnavailable("destination");
  }

  const branches = await Branch.find({
    _id: { $in: [originId, destinationId] },
    isActive: true,
  }).lean();

  const byId = new Map(
    branches.map((branch) => [String(branch._id), branch]),
  );

  const origin = byId.get(String(originId));
  const destination = byId.get(String(destinationId));

  if (!origin) {
    throw branchUnavailable("origin");
  }
  if (!destination) {
    throw branchUnavailable("destination");
  }

  return { origin, destination };
}

function chargeFor(origin, destination, weightKg) {
  try {
    return calculateCharge({
      originDistrict: origin.district,
      destinationDistrict: destination.district,
      weightKg,
    });
  } catch (error) {
    if (error instanceof RangeError) {
      throw new AppError(error.message, 422, "weight_invalid");
    }
    throw error;
  }
}

function productAmountFor(paymentMethod, value) {
  if (paymentMethod !== "cod") {
    return 0;
  }

  const amount = Number(value ?? 0);

  if (!Number.isInteger(amount) || amount < 0) {
    throw new AppError(
      "Enter a valid product amount.",
      422,
      "product_amount_invalid",
    );
  }

  return amount;
}

export async function createParcel(actor, input) {
  authorize(actor, "parcel:create");
  await connectDB();

  const { origin, destination } = await loadActiveBranches(
    input.originBranch,
    input.destinationBranch,
  );

  const weightKg = Number(input.weightKg);
  const charge = chargeFor(origin, destination, weightKg);
  const productAmount = productAmountFor(
    input.paymentMethod,
    input.productAmount,
  );
  const bookedAt = new Date();
  const estimated = estimateDeliveryDate({
    originDistrict: origin.district,
    destinationDistrict: destination.district,
    bookedAt,
  });
  const isCod = input.paymentMethod === "cod";

  let parcel = null;

  for (let attempt = 0; attempt < MAX_ID_ATTEMPTS; attempt += 1) {
    try {
      parcel = await Parcel.create({
        trackingId: generateTrackingId(),
        customer: actor._id,
        createdBy: actor._id,
        originBranch: origin._id,
        destinationBranch: destination._id,
        currentBranch: origin._id,
        receiver: {
          name: input.receiverName,
          phone: input.receiverPhone,
          address: input.receiverAddress,
        },
        weightKg,
        paymentMethod: input.paymentMethod,
        paymentStatus: isCod ? "na" : "unpaid",
        productAmount,
        charge,
        status: "booked",
        estimatedDeliveryDate: estimated,
        failure: null,
        cod: {
          amountDue: isCod ? charge.total + productAmount : 0,
          collected: 0,
        },
        refundPending: false,
      });
      break;
    } catch (error) {
      if (isDuplicateKey(error)) {
        continue;
      }
      throw error;
    }
  }

  if (!parcel) {
    throw new AppError(
      "We could not issue a tracking ID. Please try again.",
      503,
      "tracking_id_unavailable",
    );
  }

  await TrackingEvent.create({
    parcel: parcel._id,
    status: "booked",
    branch: origin._id,
    actor: actor._id,
    actorRole: actor.role,
    note: `Parcel booked at ${origin.code}.`,
    at: bookedAt,
  });

  return parcel;
}

export async function listParcels(actor, options = {}) {
  authorize(actor, "parcel:list");
  await connectDB();

  const clauses = [parcelScope(actor)];
  const term = searchFilter(
    ["trackingId", "receiver.name", "receiver.phone", "receiver.address"],
    options.search,
  );

  if (term) {
    clauses.push(term);
  }
  if (PARCEL_STATUSES.includes(options.status)) {
    clauses.push({ status: options.status });
  }
  if (["prepaid", "cod"].includes(options.paymentMethod)) {
    clauses.push({ paymentMethod: options.paymentMethod });
  }

  const filter = clauses.length === 1 ? clauses[0] : { $and: clauses };
  const total = await Parcel.countDocuments(filter);
  const meta = pageMeta(total, options.page);
  const query = Parcel.find(filter)
    .populate({ path: "originBranch", select: "name code district division" })
    .populate({
      path: "destinationBranch",
      select: "name code district division",
    })
    .sort({ createdAt: -1, _id: -1 })
    .skip(meta.skip)
    .limit(meta.limit);

  if (options.withCustomer) {
    query.populate({ path: "customer", select: "name email phone" });
  }

  const parcels = await query.lean();

  return { parcels, ...meta };
}

export async function countParcels(actor) {
  authorize(actor, "parcel:list");
  await connectDB();

  return Parcel.countDocuments(parcelScope(actor));
}

export async function getParcelForActor(actor, id, options = {}) {
  if (!isObjectId(id)) {
    throw notFound("Parcel not found.");
  }

  await connectDB();

  const query = Parcel.findById(id)
    .populate({ path: "originBranch", select: "name code district division" })
    .populate({
      path: "destinationBranch",
      select: "name code district division",
    })
    .populate({
      path: "currentBranch",
      select: "name code district division",
    });

  if (options.withPeople) {
    query
      .populate({ path: "customer", select: "name email phone" })
      .populate({ path: "createdBy", select: "name email" });
  }

  const parcel = await query.lean();

  if (!parcel) {
    throw notFound("Parcel not found.");
  }

  authorize(actor, "parcel:read", parcel);

  const events = await TrackingEvent.find({ parcel: parcel._id })
    .populate({ path: "branch", select: "name code" })
    .sort({ at: 1, _id: 1 })
    .lean();

  return { parcel, events };
}

export async function cancelParcel(actor, id) {
  if (!isObjectId(id)) {
    throw notFound("Parcel not found.");
  }

  await connectDB();

  const parcel = await Parcel.findById(id);

  if (!parcel) {
    throw notFound("Parcel not found.");
  }

  authorize(actor, "parcel:cancel", parcel);

  const cancelledAt = new Date();
  const update = {
    status: "cancelled",
    cancelledAt,
    cancelledBy: actor._id,
  };

  if (parcel.paymentStatus === "paid") {
    update.refundPending = true;
  }

  const cancelled = await Parcel.findOneAndUpdate(
    { _id: parcel._id, status: parcel.status },
    { $set: update },
    { new: true },
  );

  if (!cancelled) {
    throw conflict(
      "This parcel changed while you were cancelling it. Refresh and try again.",
    );
  }

  await TrackingEvent.create({
    parcel: cancelled._id,
    status: "cancelled",
    branch: cancelled.currentBranch ?? null,
    actor: actor._id,
    actorRole: actor.role,
    note:
      actor.role === "admin"
        ? "Cancelled by an administrator."
        : "Cancelled by the customer.",
    at: cancelledAt,
  });

  return cancelled;
}
