import { connectDB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import "@/models/Branch";
import Parcel from "@/models/Parcel";
import TrackingEvent from "@/models/TrackingEvent";

const BRANCH_FIELDS = "name code district division";

function normalizeTrackingId(value) {
  return String(value || "").trim().toUpperCase();
}

function branchArea(branch) {
  if (!branch) {
    return null;
  }

  return {
    name: branch.name,
    code: branch.code,
    district: branch.district,
    division: branch.division,
  };
}

export function publicTrackingView(parcel, events = []) {
  return {
    trackingId: parcel.trackingId,
    status: parcel.status,
    bookedAt: parcel.createdAt,
    estimatedDeliveryDate: parcel.estimatedDeliveryDate,
    origin: branchArea(parcel.originBranch),
    destination: branchArea(parcel.destinationBranch),
    currentBranch: branchArea(parcel.currentBranch),
    events: events.map((event) => ({
      status: event.status,
      at: event.at,
      branch: branchArea(event.branch),
    })),
  };
}

export async function trackPublicParcel(rawTrackingId) {
  const trackingId = normalizeTrackingId(rawTrackingId);

  if (!trackingId) {
    throw new AppError("Enter a tracking ID.", 422, "tracking_invalid");
  }

  await connectDB();

  const parcel = await Parcel.findOne({ trackingId })
    .select(
      "trackingId status createdAt estimatedDeliveryDate originBranch destinationBranch currentBranch",
    )
    .populate({ path: "originBranch", select: BRANCH_FIELDS })
    .populate({ path: "destinationBranch", select: BRANCH_FIELDS })
    .populate({ path: "currentBranch", select: BRANCH_FIELDS })
    .lean();

  if (!parcel) {
    throw new AppError(
      "We couldn't find a parcel with that tracking ID. Check the ID and try again.",
      404,
      "tracking_not_found",
    );
  }

  const events = await TrackingEvent.find({ parcel: parcel._id })
    .select("status at branch")
    .populate({ path: "branch", select: BRANCH_FIELDS })
    .sort({ at: 1, _id: 1 })
    .lean();

  return publicTrackingView(parcel, events);
}
