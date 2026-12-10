import { connectDB } from "@/lib/db";
import { AppError, isDuplicateKey, invalid, notFound } from "@/lib/errors";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createResetToken, hashToken } from "@/lib/auth/reset-token";
import { appUrl, isDevelopment } from "@/lib/env";
import { sendPasswordResetEmail } from "@/lib/mailer";
import { ROLES } from "@/lib/roles";
import PasswordResetToken from "@/models/PasswordResetToken";
import User from "@/models/User";

const RESET_TTL_MS = 30 * 60 * 1000;
const HANDOFF_ROLES = Object.values(ROLES);

function assertHandoffUser(user) {
  if (!HANDOFF_ROLES.includes(user.role)) {
    throw new AppError(
      "This email is already registered with another service. Sign in with that account or use a different Google account.",
      409,
      "google_conflict",
    );
  }
}

export async function signUpCustomer({ name, email, phone, password }) {
  await connectDB();

  const existing = await User.exists({ email });
  if (existing) {
    throw new AppError(
      "An account with this email already exists.",
      409,
      "email_taken",
    );
  }

  const passwordHash = await hashPassword(password);

  try {
    return await User.create({
      name,
      email,
      phone,
      passwordHash,
      role: ROLES.CUSTOMER,
      status: "active",
    });
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new AppError(
        "An account with this email already exists.",
        409,
        "email_taken",
      );
    }
    throw error;
  }
}

export async function signIn({ email, password }) {
  await connectDB();

  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user || !user.passwordHash) {
    await verifyPassword(password, null);
    throw invalid("Invalid email or password.");
  }

  const valid = await verifyPassword(password, user.passwordHash);

  if (!valid) {
    throw invalid("Invalid email or password.");
  }

  if (user.status !== "active") {
    throw new AppError(
      "This account is not active. Please contact support.",
      403,
      "account_inactive",
    );
  }

  return user;
}

export async function signInWithGoogle({
  googleId,
  email,
  name,
  picture,
  emailVerified,
}) {
  if (!emailVerified) {
    throw new AppError(
      "Your Google email is not verified.",
      403,
      "google_unverified",
    );
  }

  await connectDB();

  let user = await User.findOne({ googleId });

  if (!user) {
    user = await User.findOne({ email });
  }

  if (user) {
    if (user.status !== "active") {
      throw new AppError(
        "This account is not active. Please contact support.",
        403,
        "account_inactive",
      );
    }

    assertHandoffUser(user);

    if (!user.googleId) {
      user.googleId = googleId;
      if (!user.picture && picture) {
        user.picture = picture.slice(0, 500);
      }
      await user.save();
    } else if (user.googleId !== googleId) {
      throw new AppError(
        "This email is already linked to another sign-in method.",
        409,
        "google_conflict",
      );
    }

    return user;
  }

  const safeName =
    (name || email.split("@")[0]).trim().slice(0, 80) || "Customer";

  try {
    return await User.create({
      name: safeName,
      email,
      googleId,
      picture: picture ? picture.slice(0, 500) : null,
      role: ROLES.CUSTOMER,
      status: "active",
    });
  } catch (error) {
    if (isDuplicateKey(error)) {
      const existing = await User.findOne({
        $or: [{ googleId }, { email }],
      });
      if (existing && existing.status === "active") {
        assertHandoffUser(existing);
        return existing;
      }
    }
    throw error;
  }
}

export async function requestPasswordReset(email) {
  await connectDB();

  const user = await User.findOne({ email, status: "active" }).select(
    "name email",
  );

  if (!user) {
    return { delivered: false, devResetUrl: null };
  }

  await PasswordResetToken.deleteMany({ user: user._id });

  const { token, tokenHash } = createResetToken();

  await PasswordResetToken.create({
    user: user._id,
    tokenHash,
    expiresAt: new Date(Date.now() + RESET_TTL_MS),
  });

  const resetUrl = `${appUrl()}/reset-password/${token}`;

  let result;

  try {
    result = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });
  } catch (error) {
    console.error("Password reset email failed", error);
    result = { sent: false, reason: "error" };
  }

  const devResetUrl =
    isDevelopment() && result.reason === "not_configured" ? resetUrl : null;

  return { delivered: result.sent, devResetUrl };
}

export async function isResetTokenValid(token) {
  if (!token) {
    return false;
  }

  await connectDB();

  const record = await PasswordResetToken.findOne({
    tokenHash: hashToken(token),
    usedAt: null,
    expiresAt: { $gt: new Date() },
  }).lean();

  return Boolean(record);
}

export async function resetPassword({ token, password }) {
  await connectDB();

  const record = await PasswordResetToken.findOneAndUpdate(
    {
      tokenHash: hashToken(token),
      usedAt: null,
      expiresAt: { $gt: new Date() },
    },
    { $set: { usedAt: new Date() } },
    { new: true },
  );

  if (!record) {
    throw invalid("This reset link is invalid or has expired.");
  }

  const user = await User.findById(record.user);

  if (!user) {
    throw invalid("This reset link is invalid or has expired.");
  }

  user.passwordHash = await hashPassword(password);
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  await user.save();

  await PasswordResetToken.deleteMany({
    user: user._id,
    _id: { $ne: record._id },
  });

  return user;
}

export async function updateProfile(userId, { name, phone, picture }) {
  await connectDB();

  const user = await User.findById(userId);

  if (!user) {
    throw notFound("Account not found.");
  }

  if (user.status !== "active") {
    throw new AppError("This account is not active.", 403, "account_inactive");
  }

  user.name = name;
  user.phone = phone || null;
  user.picture = picture || null;
  await user.save();

  return user;
}
