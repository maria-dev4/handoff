import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck,
  Inbox,
  Package,
  Send,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";
import { getOperatorOverview } from "@/services/operator-service";

export const metadata = { title: "Operator overview" };

const stats = [
  {
    key: "atBranch",
    label: "At my branch",
    tab: "at_branch",
    icon: Package,
    description: "Parcels waiting for your team",
  },
  {
    key: "incoming",
    label: "Incoming",
    tab: "incoming",
    icon: Inbox,
    description: "In transit to this branch",
  },
  {
    key: "outForDelivery",
    label: "Out for delivery",
    tab: "at_branch",
    icon: Send,
    description: "With a rider right now",
  },
  {
    key: "failed",
    label: "Failed attempts",
    tab: "at_branch",
    icon: AlertTriangle,
    description: "Waiting for a retry",
  },
];

export default async function OperatorOverviewPage() {
  const user = await requireRole("operator");
  const overview = await getOperatorOverview(user);
  const firstName = user.name.split(" ")[0];
  const branch = overview.branch;

  return (
    <div>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description={
          branch
            ? `You are working at ${branch.name} (${branch.code}). Receive, dispatch and deliver parcels connected to your branch.`
            : "Your account is not assigned to a branch yet. Ask an administrator to assign one."
        }
        action={
          <Button href="/operator/parcels">
            <Package size={16} strokeWidth={2} />
            Open parcel desk
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.label}
              href={`/operator/parcels?tab=${stat.tab}`}
              className="focus-ring group rounded-xl border border-line bg-card p-5 shadow-card transition-colors hover:border-teal/50"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
                  <Icon size={17} strokeWidth={1.75} />
                </span>
                <span className="text-2xl font-semibold tracking-tight text-body">
                  {overview[stat.key]}
                </span>
              </div>
              <p className="mt-3 text-sm font-medium text-body">{stat.label}</p>
              <p className="mt-0.5 text-xs text-muted">{stat.description}</p>
            </Link>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
              <CalendarCheck size={17} strokeWidth={1.75} />
            </span>
            <h2 className="text-base font-semibold text-body">Today</h2>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Booked here
              </dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight text-body">
                {overview.bookedToday}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Delivered here
              </dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight text-body">
                {overview.deliveredToday}
              </dd>
            </div>
          </dl>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Quick actions</h2>
          <div className="mt-4 space-y-2">
            <Link
              href="/operator/parcels?tab=incoming"
              className="focus-ring flex items-center justify-between rounded-lg border border-line px-4 py-3 text-sm text-body transition-colors hover:bg-page"
            >
              Receive incoming parcels
              <ArrowRight size={16} strokeWidth={2} className="text-muted" />
            </Link>
            <Link
              href="/operator/parcels?tab=at_branch"
              className="focus-ring flex items-center justify-between rounded-lg border border-line px-4 py-3 text-sm text-body transition-colors hover:bg-page"
            >
              Work the parcel desk
              <ArrowRight size={16} strokeWidth={2} className="text-muted" />
            </Link>
            <Link
              href="/operator/parcels?tab=booked_here"
              className="focus-ring flex items-center justify-between rounded-lg border border-line px-4 py-3 text-sm text-body transition-colors hover:bg-page"
            >
              Review parcels booked here
              <ArrowRight size={16} strokeWidth={2} className="text-muted" />
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
