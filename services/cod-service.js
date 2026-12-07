import { connectDB } from "@/lib/db";
import {
  conflict,
  forbidden,
  invalid,
  notFound,
  unauthorized,
} from "@/lib/errors";
import { authorize } from "@/lib/policy";
import CodCollection from "@/models/CodCollection";
import Parcel from "@/models/Parcel";

function idOf(value) {
  if (!value) {
    return null;
  }
  return String(value._id ?? value);
}

function isObjectId(value) {
  return /^[a-f0-9]{24}$/i.test(String(value || ""));
}

function destinationBranchOf(parcel) {
  return parcel.destinationBranch?._id ?? parcel.destinationBranch;
}

function cashCovered(parcel) {
  const due = Number(parcel.cod?.amountDue || 0);
  const collected = Number(parcel.cod?.collected || 0);
  return due <= 0 || (Boolean(parcel.cod?.collectedAt) && collected >= due);
}

export function canCollectCod(actor, parcel) {
  if (!actor || !parcel) {
    return false;
  }

  if (parcel.paymentMethod !== "cod" || parcel.status !== "out_for_delivery") {
    return false;
  }

  if (cashCovered(parcel)) {
    return false;
  }

  if (actor.role === "admin") {
    return true;
  }

  return (
    actor.role === "operator" &&
    Boolean(actor.branch) &&
    idOf(actor.branch) === idOf(parcel.destinationBranch)
  );
}

export async function recordCodCollection(actor, parcelId, amountCollected) {
  if (!actor) {
    throw unauthorized();
  }

  if (!isObjectId(parcelId)) {
    throw notFound("Parcel not found.");
  }

  await connectDB();

  const parcel = await Parcel.findById(parcelId).populate({
    path: "destinationBranch",
    select: "name code",
  });

  if (!parcel) {
    throw notFound("Parcel not found.");
  }

  authorize(actor, "cod:collect", parcel);

  if (actor.role === "operator" && idOf(actor.branch) !== idOf(parcel.destinationBranch)) {
    throw forbidden("Only the destination branch can record cash for this parcel.");
  }

  if (parcel.paymentMethod !== "cod") {
    throw conflict("This parcel is not cash on delivery.");
  }

  if (parcel.status !== "out_for_delivery") {
    throw conflict(
      "Cash can only be recorded while the parcel is out for delivery.",
    );
  }

  const amount = Number(amountCollected);

  if (!Number.isInteger(amount) || amount <= 0) {
    throw invalid("Enter the cash amount collected.");
  }

  const due = Number(parcel.cod?.amountDue || 0);

  if (amount < due) {
    throw invalid(
      `Collected cash must cover the full amount due of BDT ${due}.`,
    );
  }

  if (cashCovered(parcel)) {
    throw conflict("Cash has already been recorded for this parcel.");
  }

  const collectedAt = new Date();
  const updated = await Parcel.findOneAndUpdate(
    {
      _id: parcel._id,
      status: "out_for_delivery",
      "cod.collectedAt": null,
    },
    {
      $set: {
        "cod.collected": amount,
        "cod.collectedAt": collectedAt,
        "cod.collectedBy": actor._id,
      },
    },
    { new: true },
  );

  if (!updated) {
    throw conflict(
      "This parcel changed while you were recording the cash. Refresh and try again.",
    );
  }

  await CodCollection.create({
    parcel: parcel._id,
    branch: destinationBranchOf(parcel),
    operator: actor._id,
    amountDue: due,
    amountCollected: amount,
    at: collectedAt,
  });

  return updated;
}
