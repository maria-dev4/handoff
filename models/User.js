import mongoose from "mongoose";
import { ROLES } from "@/lib/roles";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: {
      type: String,
      select: false,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    role: {
      type: String,
      required: true,
      enum: Object.values(ROLES),
      default: ROLES.CUSTOMER,
    },
    status: {
      type: String,
      required: true,
      enum: ["active", "suspended", "deactivated"],
      default: "active",
    },
    phone: {
      type: String,
      trim: true,
      default: null,
    },
    picture: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null,
    },
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
      validate: {
        validator(value) {
          return this.role !== ROLES.OPERATOR || Boolean(value);
        },
        message: "Operators must belong to a branch.",
      },
    },
    sessionVersion: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ branch: 1 });

export default mongoose.models.User || mongoose.model("User", userSchema);
