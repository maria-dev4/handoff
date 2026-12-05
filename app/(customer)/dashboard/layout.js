import DashboardShell from "@/components/layout/DashboardShell";
import { requireRole } from "@/lib/auth/current-user";

export default async function CustomerLayout({ children }) {
  const user = await requireRole("customer");

  return (
    <DashboardShell user={user} role="customer">
      {children}
    </DashboardShell>
  );
}
