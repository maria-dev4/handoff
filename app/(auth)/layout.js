import { redirect } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import { getCurrentUser } from "@/lib/auth/current-user";
import { homeForRole } from "@/lib/roles";

export default async function AuthLayout({ children }) {
  const user = await getCurrentUser();

  if (user) {
    redirect(homeForRole(user.role));
  }

  return <AuthShell>{children}</AuthShell>;
}
