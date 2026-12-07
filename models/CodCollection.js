import mongoose from "mongoose";

const codCollectionSchema = new mongoose.Schema(
  {
    parcel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Parcel",
      required: true,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    operator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amountDue: {
      type: Number,
      required: true,
      min: 0,
    },
    amountCollected: {
      type: Number,
      required: true,
      min: 0,
    },
    at: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  { timestamps: false },
);

codCollectionSchema.index({ parcel: 1 });
codCollectionSchema.index({ branch: 1, at: -1 });

export default mongoose.models.CodCollection ||
  mongoose.model("CodCollection", codCollectionSchema);
