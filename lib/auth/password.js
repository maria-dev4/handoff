import bcrypt from "bcryptjs";

const ROUNDS = 12;
let placeholderHash = null;

export function hashPassword(password) {
  return bcrypt.hash(password, ROUNDS);
}

export async function verifyPassword(password, hash) {
  if (!hash) {
    placeholderHash ??= await bcrypt.hash(
      "handoff-placeholder-password",
      10,
    );
    await bcrypt.compare(password, placeholderHash);
    return false;
  }

  return bcrypt.compare(password, hash);
}
