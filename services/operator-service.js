import mongoose from "mongoose";
import { PARCEL_STATUSES, TERMINAL_STATUSES } from "@/config/statuses";
import { connectDB } from "@/lib/db";
import { forbidden } from "@/lib/errors";
import { pageMeta } from "@/lib/pagination";
import { authorize } from "@/lib/policy";
import { searchFilter } from "@/lib/search";
import CodCollection from "@/models/CodCollection";
import Parcel from "@/models/Parcel";
import TrackingEvent from "@/models/TrackingEvent";

export const OPERATOR_TABS = [
  { key: "at_branch", label: "At my branch" },
  { key: "incoming", label: "Incoming" },
  { key: "booked_here", label: "Booked here" },
  { key: "destined_here", label: "Destined here" },
];

function idOf(value) {
  if (!value) {
    return null;
  }
  return String(value._id ?? value);
}

function branchIdOf(actor) {
  const branchId = idOf(actor?.branch);

  if (!branchId) {
    throw forbidden("Your account is not assigned to a branch.");
  }

  return branchId;
}

function tabFilter(tab, branchId) {
  if (tab === "incoming") {
    return { destinationBranch: branchId, status: "in_transit" };
  }

  if (tab === "booked_here") {
    return { originBranch: branchId };
  }

  if (tab === "destined_here") {
    return { destinationBranch: branchId };
  }

  return {
    currentBranch: branchId,
    status: { $nin: TERMINAL_STATUSES },
  };
}

export async function listOperatorParcels(actor, options = {}) {
  authorize(actor, "operator:read");
  await connectDB();

  const branchId = branchIdOf(actor);
  const tab = OPERATOR_TABS.some((item) => item.key === options.tab)
    ? options.tab
    : "at_branch";

  const clauses = [
    { $or: [{ originBranch: branchId }, { destinationBranch: branchId }] },
    tabFilter(tab, branchId),
  ];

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

  const filter = { $and: clauses };
  const total = await Parcel.countDocuments(filter);
  const meta = pageMeta(total, options.page);
  const parcels = await Parcel.find(filter)
    .populate({ path: "originBranch", select: "name code district division" })
    .populate({
      path: "destinationBranch",
      select: "name code district division",
    })
    .sort({ updatedAt: -1, _id: -1 })
    .skip(meta.skip)
    .limit(meta.limit)
    .lean();

  return { parcels, tab, ...meta };
}

export async function getOperatorOverview(actor) {
  authorize(actor, "operator:read");
  await connectDB();

  const branchId = branchIdOf(actor);
  const branchObjectId = mongoose.Types.ObjectId.isValid(branchId)
    ? new mongoose.Types.ObjectId(branchId)
    : branchId;
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const receivedStatuses = ["received_at_origin", "received_at_destination"];

  const [
    received,
    readyToSend,
    arriving,
    outForDelivery,
    delivered,
    failed,
    bookedToday,
    deliveredToday,
    codTotals,
    atBranch,
  ] = await Promise.all([
    TrackingEvent.countDocuments({
      branch: branchId,
      status: { $in: receivedStatuses },
      at: { $gte: startOfDay },
    }),
    Parcel.countDocuments({
      currentBranch: branchId,
      status: { $in: receivedStatuses },
    }),
    Parcel.countDocuments({
      destinationBranch: branchId,
      status: "in_transit",
    }),
    Parcel.countDocuments({
      destinationBranch: branchId,
      status: "out_for_delivery",
    }),
    Parcel.countDocuments({
      destinationBranch: branchId,
      status: "delivered",
    }),
    Parcel.countDocuments({
      destinationBranch: branchId,
      status: "failed",
    }),
    Parcel.countDocuments({
      originBranch: branchId,
      createdAt: { $gte: startOfDay },
    }),
    Parcel.countDocuments({
      destinationBranch: branchId,
      status: "delivered",
      deliveredAt: { $gte: startOfDay },
    }),
    CodCollection.aggregate([
      { $match: { branch: branchObjectId } },
      {
        $group: {
          _id: null,
          amount: { $sum: "$amountCollected" },
        },
      },
    ]),
    Parcel.countDocuments({
      currentBranch: branchId,
      status: { $nin: TERMINAL_STATUSES },
    }),
  ]);

  return {
    branch: actor.branch,
    received,
    readyToSend,
    arriving,
    outForDelivery,
    delivered,
    failed,
    codCollected: codTotals[0]?.amount || 0,
    atBranch,
    incoming: arriving,
    bookedToday,
    deliveredToday,
  };
}
