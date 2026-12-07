import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  CalendarCheck,
  CheckCircle2,
  Inbox,
  Package,
  Send,
  Truck,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { requireRole } from "@/lib/auth/current-user";
import { formatCurrency } from "@/lib/format";
import { getOperatorOverview } from "@/services/operator-service";

export const metadata = { title: "Operator overview" };

const stats = [
  {
    key: "received",
    label: "Received",
    href: "/operator/parcels?tab=at_branch",
    icon: Inbox,
    description: "Received at your branch today",
  },
  {
    key: "readyToSend",
    label: "Ready to send",
    href: "/operator/parcels?tab=at_branch",
    icon: Package,
    description: "Waiting at your branch",
  },
  {
    key: "arriving",
    label: "Arriving",
    href: "/operator/parcels?tab=incoming",
    icon: Truck,
    description: "In transit to this branch",
    tone: "warning",
  },
  {
    key: "outForDelivery",
    label: "Out for delivery",
    href: "/operator/parcels?tab=at_branch&status=out_for_delivery",
    icon: Send,
    description: "With a rider right now",
    tone: "info",
  },
  {
    key: "delivered",
    label: "Delivered",
    href: "/operator/parcels?tab=destined_here&status=delivered",
    icon: CheckCircle2,
    description: "Completed at this branch",
    tone: "success",
  },
  {
    key: "failed",
    label: "Failed",
    href: "/operator/parcels?tab=destined_here&status=failed",
    icon: AlertTriangle,
    description: "Waiting for a retry",
    tone: "danger",
  },
  {
    key: "codCollected",
    label: "COD collected",
    href: "/operator/parcels?tab=destined_here&status=delivered",
    icon: Banknote,
    description: "Cash recorded at this branch",
    money: true,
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
        {stats.map((stat) => (
          <StatCard
            key={stat.key}
            label={stat.label}
            value={
              stat.money
                ? formatCurrency(overview[stat.key])
                : overview[stat.key]
            }
            description={stat.description}
            icon={stat.icon}
            href={stat.href}
            tone={stat.tone}
          />
        ))}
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
