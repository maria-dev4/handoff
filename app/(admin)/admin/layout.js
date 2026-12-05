import DashboardShell from "@/components/layout/DashboardShell";
import { requireRole } from "@/lib/auth/current-user";

export default async function AdminLayout({ children }) {
  const user = await requireRole("admin");

  return (
    <DashboardShell user={user} role="admin">
      {children}
    </DashboardShell>
  );
}
