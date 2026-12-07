import { notFound } from "next/navigation";
import {
  ArrowRight,
  Banknote,
  Mail,
  MapPin,
  Package,
  Phone,
  UserRound,
} from "lucide-react";
import CancelParcelForm from "@/components/parcels/CancelParcelForm";
import ChargeSummary from "@/components/parcels/ChargeSummary";
import StatusBadge from "@/components/parcels/StatusBadge";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import {
  paymentMethodLabel,
  paymentStatusMeta,
  parcelStatusMeta,
} from "@/config/statuses";
import { requireRole } from "@/lib/auth/current-user";
import { AppError } from "@/lib/errors";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatWeight,
} from "@/lib/format";
import { can } from "@/lib/policy";
import { getParcelForActor } from "@/services/parcel-service";

export const metadata = { title: "Parcel oversight" };

function DetailRow({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-body">{children}</dd>
    </div>
  );
}

export default async function AdminParcelDetailPage({ params }) {
  const user = await requireRole("admin");
  const { id } = await params;

  let result;

  try {
    result = await getParcelForActor(user, id, { withPeople: true });
  } catch (error) {
    if (error instanceof AppError && [403, 404].includes(error.status)) {
      notFound();
    }
    throw error;
  }

  const { parcel, events } = result;
  const canCancel = can(user, "parcel:cancel", parcel);
  const paymentMeta = paymentStatusMeta(parcel.paymentStatus);
  const isCod = parcel.paymentMethod === "cod";
  const codDue = Number(parcel.cod?.amountDue || 0);
  const codCollected = Number(parcel.cod?.collected || 0);

  return (
    <div>
      <PageHeader
        title={`Parcel ${parcel.trackingId}`}
        description={`${parcel.originBranch?.name} → ${parcel.destinationBranch?.name} · Currently ${
          parcel.currentBranch?.name || "in transit"
        }`}
        action={
          <Button href="/admin/parcels" variant="secondary" size="sm">
            Back to parcels
          </Button>
        }
      />

      {parcel.status === "cancelled" ? (
        <Alert tone="info" className="mt-5">
          This parcel was cancelled on {formatDateTime(parcel.cancelledAt)}.
        </Alert>
      ) : null}

      {parcel.refundPending ? (
        <Alert tone="warning" className="mt-5">
          This parcel was paid before it was cancelled. A refund is pending.
        </Alert>
      ) : null}

      <Card className="mt-6 p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-tint text-teal-deep">
              <Package size={20} strokeWidth={1.75} />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                Tracking ID
              </p>
              <p className="text-lg font-semibold tracking-tight text-body">
                {parcel.trackingId}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={parcel.status} />
            <Badge tone={paymentMeta.tone} capitalize={false}>
              {paymentMeta.label}
            </Badge>
            {isCod ? (
              <Badge
                tone={codCollected >= codDue && codDue > 0 ? "success" : "warning"}
                capitalize={false}
              >
                {codCollected >= codDue && codDue > 0
                  ? "Cash collected"
                  : "Cash due"}
              </Badge>
            ) : null}
          </div>
        </div>

        <dl className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-4">
          <DetailRow label="Booked">{formatDate(parcel.createdAt)}</DetailRow>
          <DetailRow label="Estimated delivery">
            {formatDate(parcel.estimatedDeliveryDate)}
          </DetailRow>
          <DetailRow label="Delivery charge">
            {formatCurrency(parcel.charge?.total)}
          </DetailRow>
          <DetailRow label="Payment method">
            {paymentMethodLabel(parcel.paymentMethod)}
          </DetailRow>
        </dl>
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">
              Tracking timeline
            </h2>
            {events.length === 0 ? (
              <p className="mt-3 text-sm text-muted">
                No tracking activity has been recorded yet.
              </p>
            ) : (
              <ol className="mt-5 space-y-5">
                {events.map((event) => (
                  <li
                    key={String(event._id)}
                    className="relative border-l border-line pb-1 pl-5 last:pb-0"
                  >
                    <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-teal ring-4 ring-card" />
                    <p className="text-sm font-medium text-body">
                      {parcelStatusMeta(event.status).label}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {formatDateTime(event.at)}
                      {event.branch?.name ? ` · ${event.branch.name}` : ""}
                    </p>
                    {event.note ? (
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {event.note}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">Route</h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
              <div className="rounded-lg border border-line bg-page/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Pickup
                </p>
                <p className="mt-1 font-medium text-body">
                  {parcel.originBranch?.name}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {parcel.originBranch?.code} · {parcel.originBranch?.district}
                </p>
              </div>

              <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-teal-tint text-teal-deep sm:flex">
                <ArrowRight size={16} strokeWidth={2} />
              </span>

              <div className="rounded-lg border border-line bg-page/50 p-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted">
                  Delivery
                </p>
                <p className="mt-1 font-medium text-body">
                  {parcel.destinationBranch?.name}
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {parcel.destinationBranch?.code} ·{" "}
                  {parcel.destinationBranch?.district}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">Customer</h2>
            <dl className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-3">
                <UserRound
                  size={17}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Name
                  </dt>
                  <dd className="mt-0.5 text-sm text-body">
                    {parcel.customer?.name || "—"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail
                  size={17}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Email
                  </dt>
                  <dd className="mt-0.5 break-all text-sm text-body">
                    {parcel.customer?.email || "—"}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone
                  size={17}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Phone
                  </dt>
                  <dd className="mt-0.5 text-sm text-body">
                    {parcel.customer?.phone || "—"}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">Receiver</h2>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <UserRound
                  size={17}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Name
                  </dt>
                  <dd className="mt-0.5 text-sm text-body">
                    {parcel.receiver?.name}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone
                  size={17}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Mobile
                  </dt>
                  <dd className="mt-0.5 text-sm text-body">
                    {parcel.receiver?.phone}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 sm:col-span-2">
                <MapPin
                  size={17}
                  strokeWidth={1.75}
                  className="mt-0.5 shrink-0 text-teal-deep"
                />
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Address
                  </dt>
                  <dd className="mt-0.5 text-sm leading-relaxed text-body">
                    {parcel.receiver?.address}
                  </dd>
                </div>
              </div>
            </dl>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">
              Charge snapshot
            </h2>
            <div className="mt-4">
              <ChargeSummary
                charge={parcel.charge}
                paymentMethod={parcel.paymentMethod}
                productAmount={parcel.productAmount}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          {canCancel ? (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-body">
                Cancel parcel
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Administrators can cancel any parcel that is not delivered or
                already cancelled. A paid parcel is flagged for a refund.
              </p>
              <div className="mt-4">
                <CancelParcelForm parcelId={String(parcel._id)} />
              </div>
            </Card>
          ) : (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-body">
                Cancellation closed
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                This parcel is {parcel.status} and can no longer change.
              </p>
            </Card>
          )}

          {isCod ? (
            <Card className="p-6">
              <div className="flex items-center gap-2">
                <Banknote
                  size={17}
                  strokeWidth={1.75}
                  className="text-teal-deep"
                />
                <h2 className="text-base font-semibold text-body">
                  Cash on delivery
                </h2>
              </div>
              <dl className="mt-4 space-y-3">
                <DetailRow label="Amount due">
                  {formatCurrency(codDue)}
                </DetailRow>
                <DetailRow label="Collected">
                  {parcel.cod?.collectedAt
                    ? `${formatCurrency(codCollected)} on ${formatDateTime(
                        parcel.cod.collectedAt,
                      )}`
                    : "Not collected yet"}
                </DetailRow>
                <DetailRow label="Collected by">
                  {parcel.cod?.collectedBy?.name || "—"}
                </DetailRow>
                <DetailRow label="Product amount">
                  {formatCurrency(parcel.productAmount)}
                </DetailRow>
              </dl>
            </Card>
          ) : null}

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">
              Parcel details
            </h2>
            <dl className="mt-4 space-y-3">
              <DetailRow label="Weight">
                {formatWeight(parcel.weightKg)}
              </DetailRow>
              <DetailRow label="Current branch">
                {parcel.currentBranch?.name || "In transit"}
              </DetailRow>
              <DetailRow label="Created by">
                {parcel.createdBy?.name || "—"}
              </DetailRow>
              <DetailRow label="Last updated">
                {formatDateTime(parcel.updatedAt)}
              </DetailRow>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
