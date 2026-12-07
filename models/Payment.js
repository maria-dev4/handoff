import mongoose from "mongoose";

export const PAYMENT_STATUSES = ["pending", "paid", "failed", "cancelled"];

const paymentSchema = new mongoose.Schema(
  {
    parcel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Parcel",
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Payment amount must be a whole taka amount.",
      },
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
      default: "BDT",
    },
    provider: {
      type: String,
      required: true,
      enum: ["sslcommerz"],
      default: "sslcommerz",
    },
    tranId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 30,
    },
    status: {
      type: String,
      required: true,
      enum: PAYMENT_STATUSES,
      default: "pending",
    },
    valId: {
      type: String,
      trim: true,
      default: null,
    },
    bankTranId: {
      type: String,
      trim: true,
      default: null,
    },
    cardType: {
      type: String,
      trim: true,
      default: null,
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: 255,
      default: null,
    },
    rawInit: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    rawValidation: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

paymentSchema.index({ parcel: 1, status: 1 });
paymentSchema.index({ customer: 1, createdAt: -1 });
paymentSchema.index({ customer: 1, status: 1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ status: 1, paidAt: -1 });
paymentSchema.index(
  { parcel: 1 },
  { unique: true, partialFilterExpression: { status: "paid" } },
);

export default mongoose.models.Payment ||
  mongoose.model("Payment", paymentSchema);
