import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connectDB } from "@/lib/db";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session-token";
import { homeForRole } from "@/lib/roles";
import User from "@/models/User";
import "@/models/Branch";

export async function getCurrentUser() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (!token) {
    return null;
  }

  const session = await verifySession(token);
  if (!session) {
    return null;
  }

  await connectDB();

  const user = await User.findById(session.userId)
    .populate({ path: "branch", select: "name code" })
    .lean();

  if (!user || user.status !== "active") {
    return null;
  }

  if ((user.sessionVersion ?? 0) !== session.sessionVersion) {
    return null;
  }

  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function requireRole(...roles) {
  const user = await requireUser();
  if (!roles.includes(user.role)) {
    redirect(homeForRole(user.role));
  }
  return user;
}
