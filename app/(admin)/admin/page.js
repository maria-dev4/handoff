import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  Clock3,
  CreditCard,
  Package,
  Truck,
  UserCog,
  Users,
  Wallet,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import { requireRole } from "@/lib/auth/current-user";
import { formatCurrency } from "@/lib/format";
import { getAdminOverview } from "@/services/dashboard-service";

export const metadata = { title: "Admin overview" };

export default async function AdminOverviewPage() {
  const user = await requireRole("admin");
  const firstName = user.name.split(" ")[0];
  const overview = await getAdminOverview(user);

  return (
    <div>
      <PageHeader
        title={`Welcome, ${firstName}`}
        description="A live view of the network, parcel movement and money collected across every branch."
        action={
          <Button href="/admin/payments" variant="secondary">
            <CreditCard size={16} strokeWidth={1.75} />
            Payment monitoring
          </Button>
        }
      />

      <section className="mt-6">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
          Network
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Customers"
            value={overview.customers}
            description="Customer accounts on the platform"
            icon={Users}
            href="/admin/users?role=customer"
          />
          <StatCard
            label="Operators"
            value={overview.operators}
            description="Branch staff accounts"
            icon={UserCog}
            href="/admin/operators"
            tone="info"
          />
          <StatCard
            label="Branches"
            value={overview.branches}
            description="Branches in the network"
            icon={Building2}
            href="/admin/branches"
            tone="neutral"
          />
          <StatCard
            label="Parcels"
            value={overview.parcels}
            description="Every parcel ever booked"
            icon={Package}
            href="/admin/parcels"
          />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
          Parcel movement
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <StatCard
            label="In transit"
            value={overview.inTransit}
            description="Moving between branches"
            icon={Truck}
            href="/admin/parcels?status=in_transit"
            tone="warning"
          />
          <StatCard
            label="Delivered"
            value={overview.delivered}
            description="Completed deliveries"
            icon={CheckCircle2}
            href="/admin/parcels?status=delivered"
            tone="success"
          />
          <StatCard
            label="Failed deliveries"
            value={overview.failed}
            description="Waiting for a retry"
            icon={AlertTriangle}
            href="/admin/parcels?status=failed"
            tone="danger"
          />
        </div>
      </section>

      <section className="mt-6">
        <h2 className="text-xs font-medium uppercase tracking-wide text-muted">
          Money
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Prepaid revenue"
            value={formatCurrency(overview.prepaidRevenue)}
            description="Validated online payments"
            icon={Wallet}
            href="/admin/payments"
            tone="success"
          />
          <StatCard
            label="Pending prepaid"
            value={formatCurrency(overview.pendingPrepaid)}
            description={`${overview.pendingPrepaidCount} ${
              overview.pendingPrepaidCount === 1 ? "booking" : "bookings"
            } still unpaid`}
            icon={Clock3}
            href="/admin/payments?tab=online&status=pending"
            tone="warning"
          />
          <StatCard
            label="COD collected"
            value={formatCurrency(overview.codCollected)}
            description="Cash collected on delivered parcels"
            icon={Banknote}
            href="/admin/payments?tab=cod"
          />
        </div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-tint text-teal-deep">
              <Package size={18} strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-body">
                Parcel oversight
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Search every parcel, inspect its route and timeline, and cancel
                any non-terminal parcel when the rules allow.
              </p>
            </div>
          </div>
          <Button
            href="/admin/parcels"
            variant="secondary"
            size="sm"
            className="mt-4"
          >
            Open parcel oversight
            <ArrowRight size={15} strokeWidth={2} />
          </Button>
        </Card>

        <Card className="p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-status-out text-status-out-ink">
              <CreditCard size={18} strokeWidth={1.75} />
            </span>
            <div>
              <h2 className="text-base font-semibold text-body">
                Payment monitoring
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Review every online payment attempt and every cash amount
                collected on delivered parcels.
              </p>
            </div>
          </div>
          <Button
            href="/admin/payments"
            variant="secondary"
            size="sm"
            className="mt-4"
          >
            Open payment monitoring
            <ArrowRight size={15} strokeWidth={2} />
          </Button>
        </Card>
      </div>
    </div>
  );
}
