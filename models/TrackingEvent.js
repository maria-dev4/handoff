import mongoose from "mongoose";
import { PARCEL_STATUSES } from "@/config/statuses";

const trackingEventSchema = new mongoose.Schema(
  {
    parcel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Parcel",
      required: true,
    },
    status: {
      type: String,
      required: true,
      enum: PARCEL_STATUSES,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    actorRole: {
      type: String,
      required: true,
      enum: ["customer", "operator", "admin", "system"],
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },
    at: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false },
);

trackingEventSchema.index({ parcel: 1, at: 1 });
trackingEventSchema.index({ branch: 1, status: 1, at: -1 });

const appendOnlyError = () =>
  new Error("Tracking events are append-only and cannot be changed.");

const blockedOperations = [
  "updateOne",
  "updateMany",
  "findOneAndUpdate",
  "deleteOne",
  "deleteMany",
  "replaceOne",
  "findOneAndDelete",
];

for (const operation of blockedOperations) {
  trackingEventSchema.pre(operation, function block(next) {
    next(appendOnlyError());
  });
}

trackingEventSchema.pre("save", function block(next) {
  if (!this.isNew) {
    next(appendOnlyError());
    return;
  }

  next();
});

export default mongoose.models.TrackingEvent ||
  mongoose.model("TrackingEvent", trackingEventSchema);
