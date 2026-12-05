import DashboardShell from "@/components/layout/DashboardShell";
import { requireRole } from "@/lib/auth/current-user";

export default async function OperatorLayout({ children }) {
  const user = await requireRole("operator");

  return (
    <DashboardShell user={user} role="operator">
      {children}
    </DashboardShell>
  );
}
