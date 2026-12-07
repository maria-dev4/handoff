import { connectDB } from "@/lib/db";
import { authorize } from "@/lib/policy";
import Branch from "@/models/Branch";
import Parcel from "@/models/Parcel";
import Payment from "@/models/Payment";
import User from "@/models/User";

function firstCount(rows) {
  return rows?.[0]?.count || 0;
}

function firstAmount(rows) {
  return rows?.[0]?.amount || 0;
}

export async function getAdminOverview(actor) {
  authorize(actor, "admin:read");
  await connectDB();

  const [roleCounts, branchCount, parcelTotals, paymentTotals] =
    await Promise.all([
      User.aggregate([
        { $match: { role: { $in: ["customer", "operator"] } } },
        { $group: { _id: "$role", count: { $sum: 1 } } },
      ]),
      Branch.countDocuments({}),
      Parcel.aggregate([
        {
          $facet: {
            parcels: [{ $count: "count" }],
            inTransit: [
              { $match: { status: "in_transit" } },
              { $count: "count" },
            ],
            delivered: [
              { $match: { status: "delivered" } },
              { $count: "count" },
            ],
            failed: [{ $match: { status: "failed" } }, { $count: "count" }],
            pendingPrepaid: [
              {
                $match: {
                  paymentMethod: "prepaid",
                  paymentStatus: "unpaid",
                  status: { $ne: "cancelled" },
                },
              },
              {
                $group: {
                  _id: null,
                  count: { $sum: 1 },
                  amount: { $sum: "$charge.total" },
                },
              },
            ],
            codCollected: [
              {
                $match: {
                  status: "delivered",
                  paymentMethod: "cod",
                },
              },
              {
                $group: {
                  _id: null,
                  amount: { $sum: { $ifNull: ["$cod.collected", 0] } },
                },
              },
            ],
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: null, amount: { $sum: "$amount" } } },
      ]),
    ]);

  const byRole = Object.fromEntries(
    roleCounts.map((row) => [row._id, row.count]),
  );
  const totals = parcelTotals[0] || {};

  return {
    customers: byRole.customer || 0,
    operators: byRole.operator || 0,
    branches: branchCount,
    parcels: firstCount(totals.parcels),
    inTransit: firstCount(totals.inTransit),
    delivered: firstCount(totals.delivered),
    failed: firstCount(totals.failed),
    prepaidRevenue: firstAmount(paymentTotals),
    pendingPrepaid: firstAmount(totals.pendingPrepaid),
    pendingPrepaidCount: firstCount(totals.pendingPrepaid),
    codCollected: firstAmount(totals.codCollected),
  };
}
