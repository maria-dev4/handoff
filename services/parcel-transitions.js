import { FAILURE_REASON_LABELS, FAILURE_REASONS, PARCEL_STATUS_META } from "@/config/statuses";
import { connectDB } from "@/lib/db";
import {
  conflict,
  forbidden,
  invalid,
  notFound,
  unauthorized,
} from "@/lib/errors";
import { authorize } from "@/lib/policy";
import Parcel from "@/models/Parcel";
import TrackingEvent from "@/models/TrackingEvent";

const MAX_NOTE = 500;

export const TRANSITION_LABELS = {
  receive_at_origin: "Receive at origin",
  dispatch: "Dispatch to destination",
  dispatch_local: "Send out for delivery",
  receive_incoming: "Receive incoming parcel",
  send_out_for_delivery: "Send out for delivery",
  deliver: "Mark delivered",
  fail: "Report failed delivery",
  retry: "Retry delivery",
};

const TRANSITIONS = [
  {
    from: "booked",
    action: "receive_at_origin",
    to: "received_at_origin",
    roles: ["operator", "admin"],
    branch: "origin",
  },
  {
    from: "received_at_origin",
    action: "dispatch",
    to: "in_transit",
    roles: ["operator", "admin"],
    branch: "origin",
    guard: "differentBranches",
  },
  {
    from: "received_at_origin",
    action: "dispatch_local",
    to: "out_for_delivery",
    roles: ["operator", "admin"],
    branch: "origin",
    guard: "sameBranch",
  },
  {
    from: "in_transit",
    action: "receive_incoming",
    to: "received_at_destination",
    roles: ["operator", "admin"],
    branch: "destination",
  },
  {
    from: "received_at_destination",
    action: "send_out_for_delivery",
    to: "out_for_delivery",
    roles: ["operator", "admin"],
    branch: "destination",
  },
  {
    from: "out_for_delivery",
    action: "deliver",
    to: "delivered",
    roles: ["operator", "admin"],
    branch: "destination",
    guard: "deliver",
  },
  {
    from: "out_for_delivery",
    action: "fail",
    to: "failed",
    roles: ["operator", "admin"],
    branch: "destination",
  },
  {
    from: "failed",
    action: "retry",
    to: "out_for_delivery",
    roles: ["operator", "admin"],
    branch: "destination",
  },
];

function idOf(value) {
  if (!value) {
    return null;
  }
  return String(value._id ?? value);
}

function isObjectId(value) {
  return /^[a-f0-9]{24}$/i.test(String(value || ""));
}

function statusLabel(status) {
  return PARCEL_STATUS_META[status]?.label || status;
}

function branchIdOf(actor) {
  return idOf(actor?.branch);
}

function branchMatches(actor, parcel, row) {
  if (actor.role === "admin") {
    return true;
  }

  const branchId = branchIdOf(actor);
  if (!branchId) {
    return false;
  }

  if (row.branch === "origin") {
    return idOf(parcel.originBranch) === branchId;
  }

  if (row.branch === "destination") {
    return idOf(parcel.destinationBranch) === branchId;
  }

  return true;
}

function branchMessage(row) {
  return row.branch === "origin"
    ? "Only the pickup branch can perform this step."
    : "Only the destination branch can perform this step.";
}

function sameBranch(parcel) {
  return idOf(parcel.originBranch) === idOf(parcel.destinationBranch);
}

function deliverGuard(parcel) {
  if (parcel.paymentMethod === "prepaid") {
    if (parcel.paymentStatus !== "paid") {
      return {
        ok: false,
        message:
          "This prepaid parcel has not been paid yet, so it cannot be delivered.",
      };
    }
    return { ok: true };
  }

  const due = Number(parcel.cod?.amountDue || 0);
  const collected = Number(parcel.cod?.collected || 0);

  if (
    due > 0 &&
    (!parcel.cod?.collectedAt || collected < due)
  ) {
    return {
      ok: false,
      message:
        "Record the cash collected before marking this COD parcel delivered.",
    };
  }

  return { ok: true };
}

function guardResult(row, parcel) {
  if (row.guard === "sameBranch" && !sameBranch(parcel)) {
    return {
      ok: false,
      message:
        "This parcel is travelling to another branch. Dispatch it instead of sending it out for delivery.",
    };
  }

  if (row.guard === "differentBranches" && sameBranch(parcel)) {
    return {
      ok: false,
      message:
        "This parcel is already in its destination district. Send it out for delivery instead.",
    };
  }

  if (row.guard === "deliver") {
    return deliverGuard(parcel);
  }

  return { ok: true };
}

function nextBranch(row, parcel) {
  if (row.action === "dispatch") {
    return null;
  }

  if (row.branch === "origin") {
    return parcel.originBranch?._id ?? parcel.originBranch;
  }

  return parcel.destinationBranch?._id ?? parcel.destinationBranch;
}

function noteFor(action, parcel, input) {
  const originCode = parcel.originBranch?.code || "the pickup branch";
  const destinationCode =
    parcel.destinationBranch?.code || "the destination branch";

  if (action === "receive_at_origin") {
    return `Received at ${originCode}.`;
  }

  if (action === "dispatch") {
    return `Dispatched from ${originCode} to ${destinationCode}.`;
  }

  if (action === "dispatch_local" || action === "send_out_for_delivery") {
    return `Out for delivery from ${destinationCode}.`;
  }

  if (action === "receive_incoming") {
    return `Received at ${destinationCode}.`;
  }

  if (action === "deliver") {
    if (parcel.paymentMethod === "cod") {
      return `Delivered at ${destinationCode}. Cash collected BDT ${parcel.cod?.collected}.`;
    }
    return `Delivered at ${destinationCode}. Prepaid charge settled.`;
  }

  if (action === "fail") {
    const reason = FAILURE_REASON_LABELS[input.reason] || "Other";
    return input.note
      ? `Delivery failed: ${reason}. ${input.note}`
      : `Delivery failed: ${reason}.`;
  }

  if (action === "retry") {
    return `Delivery retry started from ${destinationCode}.`;
  }

  return "";
}

function failureInput(action, input) {
  if (action !== "fail") {
    return null;
  }

  const reason = String(input?.reason || "").trim();

  if (!FAILURE_REASONS.includes(reason)) {
    throw invalid("Choose a reason for the failed delivery.");
  }

  const note = String(input?.note || "").trim();

  if (note.length > MAX_NOTE) {
    throw invalid("Use 500 characters or fewer for the note.");
  }

  if (reason === "other" && !note) {
    throw invalid("Add a note explaining the failed delivery.");
  }

  return { reason, note };
}

export function availableTransitions(actor, parcel) {
  if (!actor || !parcel) {
    return [];
  }

  return TRANSITIONS.filter(
    (row) =>
      row.from === parcel.status &&
      row.roles.includes(actor.role) &&
      branchMatches(actor, parcel, row) &&
      guardResult(row, parcel).ok,
  ).map((row) => ({
    action: row.action,
    to: row.to,
    label: TRANSITION_LABELS[row.action],
  }));
}

export async function transitionParcel(actor, parcelId, action, input = {}) {
  if (!actor) {
    throw unauthorized();
  }

  if (!TRANSITION_LABELS[action]) {
    throw invalid("Choose a valid parcel action.");
  }

  if (!isObjectId(parcelId)) {
    throw notFound("Parcel not found.");
  }

  await connectDB();

  const parcel = await Parcel.findById(parcelId)
    .populate({ path: "originBranch", select: "name code district" })
    .populate({ path: "destinationBranch", select: "name code district" });

  if (!parcel) {
    throw notFound("Parcel not found.");
  }

  authorize(actor, "parcel:transition", parcel);

  const row = TRANSITIONS.find(
    (candidate) =>
      candidate.action === action && candidate.from === parcel.status,
  );

  if (!row) {
    throw conflict(
      `This parcel cannot be updated while it is ${statusLabel(parcel.status).toLowerCase()}. Refresh and check its current status.`,
    );
  }

  if (!row.roles.includes(actor.role)) {
    throw forbidden("Your role cannot perform this parcel action.");
  }

  if (!branchMatches(actor, parcel, row)) {
    throw forbidden(branchMessage(row));
  }

  const guard = guardResult(row, parcel);

  if (!guard.ok) {
    throw conflict(guard.message);
  }

  const failure = failureInput(action, input);
  const updatedAt = new Date();
  const update = {
    status: row.to,
    currentBranch: nextBranch(row, parcel),
  };

  if (failure) {
    update.failure = failure;
  } else if (action === "retry") {
    update.failure = null;
  }

  if (action === "deliver") {
    update.deliveredAt = updatedAt;
  }

  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel._id, status: parcel.status },
    { $set: update },
    { new: true },
  );

  if (!updated) {
    throw conflict(
      "This parcel changed while you were updating it. Refresh and try again.",
    );
  }

  await TrackingEvent.create({
    parcel: updated._id,
    status: row.to,
    branch: update.currentBranch,
    actor: actor._id,
    actorRole: actor.role,
    note: noteFor(action, parcel, failure || {}),
    at: updatedAt,
  });

  return updated;
}
