import { Building2, ShieldCheck, Users } from "lucide-react";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Admin overview" };

const capabilities = [
  {
    icon: Building2,
    title: "Branch network",
    description: "Add branches, update coverage and control availability.",
  },
  {
    icon: Users,
    title: "People and access",
    description: "Create operators, assign branches and manage account status.",
  },
  {
    icon: ShieldCheck,
    title: "Oversight",
    description: "Review every parcel, payment and cash-on-delivery record.",
  },
];

export default async function AdminOverviewPage() {
  const user = await requireRole("admin");
  const firstName = user.name.split(" ")[0];

  return (
    <div>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="The operations console for Bangla Express Courier. Branch, people and parcel tools will appear here as your network grows."
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-body">Your workspace</h2>
          <div className="mt-5 space-y-4">
            {capabilities.map((capability) => {
              const Icon = capability.icon;
              return (
                <div key={capability.title} className="flex gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
                    <Icon size={17} strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-body">
                      {capability.title}
                    </p>
                    <p className="text-xs leading-relaxed text-muted">
                      {capability.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Account</h2>
          <dl className="mt-5 space-y-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Name
              </dt>
              <dd className="mt-1 text-sm text-body">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Email
              </dt>
              <dd className="mt-1 break-all text-sm text-body">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Access
              </dt>
              <dd className="mt-1">
                <span className="inline-flex items-center rounded-md bg-teal-tint px-2 py-0.5 text-xs font-medium text-teal-deep">
                  Administrator
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Since
              </dt>
              <dd className="mt-1 text-sm text-body">
                {formatDate(user.createdAt)}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
