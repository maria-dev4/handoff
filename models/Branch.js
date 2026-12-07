import mongoose from "mongoose";
import { DIVISIONS, DISTRICTS } from "@/config/locations";

const branchSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 12,
    },
    division: {
      type: String,
      required: true,
      enum: DIVISIONS,
    },
    district: {
      type: String,
      required: true,
      enum: DISTRICTS,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20,
    },
    location: {
      lat: { type: Number, min: -90, max: 90 },
      lng: { type: Number, min: -180, max: 180 },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

branchSchema.index({ division: 1, district: 1 });
branchSchema.index({ isActive: 1 });
branchSchema.index({ isActive: 1, name: 1 });

export default mongoose.models.Branch ||
  mongoose.model("Branch", branchSchema);
