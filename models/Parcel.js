import mongoose from "mongoose";
import { PRICING } from "@/config/pricing";
import { FAILURE_REASONS, PARCEL_STATUSES } from "@/config/statuses";

const failureSchema = new mongoose.Schema(
  {
    reason: {
      type: String,
      enum: FAILURE_REASONS,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { _id: false },
);

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 12,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    originBranch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    destinationBranch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    currentBranch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
    },
    receiver: {
      name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 80,
      },
      phone: {
        type: String,
        required: true,
        trim: true,
        maxlength: 20,
      },
      address: {
        type: String,
        required: true,
        trim: true,
        maxlength: 200,
      },
    },
    weightKg: {
      type: Number,
      required: true,
      min: PRICING.minWeightKg,
      max: PRICING.maxWeightKg,
    },
    paymentMethod: {
      type: String,
      required: true,
      enum: ["prepaid", "cod"],
    },
    paymentStatus: {
      type: String,
      required: true,
      enum: ["unpaid", "paid", "na"],
      default: "unpaid",
    },
    productAmount: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Product amount must be a whole taka amount.",
      },
    },
    charge: {
      base: { type: Number, required: true, min: 0 },
      billableKg: { type: Number, required: true, min: 1 },
      extraKg: { type: Number, required: true, min: 0 },
      extraCharge: { type: Number, required: true, min: 0 },
      total: { type: Number, required: true, min: 0 },
    },
    status: {
      type: String,
      required: true,
      enum: PARCEL_STATUSES,
      default: "booked",
    },
    estimatedDeliveryDate: {
      type: Date,
      required: true,
    },
    failure: {
      type: failureSchema,
      default: null,
    },
    cod: {
      amountDue: { type: Number, default: 0, min: 0 },
      collected: { type: Number, default: 0, min: 0 },
      collectedAt: { type: Date, default: null },
      collectedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
    },
    refundPending: {
      type: Boolean,
      default: false,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

parcelSchema.index({ customer: 1, createdAt: -1 });
parcelSchema.index({ originBranch: 1, status: 1 });
parcelSchema.index({ originBranch: 1, createdAt: -1 });
parcelSchema.index({ destinationBranch: 1, status: 1 });
parcelSchema.index({ destinationBranch: 1, status: 1, deliveredAt: -1 });
parcelSchema.index({ currentBranch: 1, status: 1 });
parcelSchema.index({ status: 1, createdAt: -1 });
parcelSchema.index({ status: 1, paymentMethod: 1, "cod.collectedAt": -1 });
parcelSchema.index({ paymentStatus: 1 });
parcelSchema.index({ paymentMethod: 1, paymentStatus: 1, status: 1 });
parcelSchema.index({ customer: 1, paymentMethod: 1, paymentStatus: 1 });

export default mongoose.models.Parcel ||
  mongoose.model("Parcel", parcelSchema);
