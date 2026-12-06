import { notFound } from "next/navigation";
import {
  ArrowRight,
  MapPin,
  Package,
  Phone,
  UserRound,
} from "lucide-react";
import CancelParcelForm from "@/components/parcels/CancelParcelForm";
import ChargeSummary from "@/components/parcels/ChargeSummary";
import PaymentForm from "@/components/parcels/PaymentForm";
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

export const metadata = { title: "Parcel details" };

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

export default async function ParcelDetailPage({ params, searchParams }) {
  const user = await requireRole("customer");
  const { id } = await params;
  const query = await searchParams;

  let result;

  try {
    result = await getParcelForActor(user, id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) {
      notFound();
    }
    throw error;
  }

  const { parcel, events } = result;
  const canCancel = can(user, "parcel:cancel", parcel);
  const canPay = can(user, "payment:initiate", parcel);
  const paymentMeta = paymentStatusMeta(parcel.paymentStatus);

  return (
    <div>
      <PageHeader
        title={`Parcel ${parcel.trackingId}`}
        description={`Booked ${formatDate(parcel.createdAt)} · ${
          parcel.originBranch?.district
        } to ${parcel.destinationBranch?.district}`}
        action={
          <Button href="/dashboard/parcels" variant="outline" size="sm">
            Back to my parcels
          </Button>
        }
      />

      {query.booked === "1" ? (
        <Alert tone="success" className="mt-5">
          Parcel booked. Your tracking ID is {parcel.trackingId}.
        </Alert>
      ) : null}

      {query.cancelled === "1" ? (
        <Alert tone="success" className="mt-5">
          Parcel cancelled. It will not move through the network.
        </Alert>
      ) : null}

      {!query.cancelled && parcel.status === "cancelled" ? (
        <Alert tone="info" className="mt-5">
          This parcel was cancelled on {formatDateTime(parcel.cancelledAt)}.
        </Alert>
      ) : null}

      {query.payment === "success" && parcel.paymentStatus === "paid" ? (
        <Alert tone="success" className="mt-5">
          Payment received. This parcel is now paid.
        </Alert>
      ) : null}

      {query.payment === "pending" && parcel.paymentStatus === "unpaid" ? (
        <Alert tone="info" className="mt-5">
          We are still confirming your payment. Refresh in a moment to see the
          latest status.
        </Alert>
      ) : null}

      {query.payment === "cancelled" && parcel.paymentStatus === "unpaid" ? (
        <Alert tone="info" className="mt-5">
          Payment was cancelled. Your booking is saved and you can pay later.
        </Alert>
      ) : null}

      {query.payment === "failed" && parcel.paymentStatus === "unpaid" ? (
        <Alert tone="warning" className="mt-5">
          The payment was not completed. Your booking is saved and you can try
          again.
        </Alert>
      ) : null}

      {query.payment === "invalid" && parcel.paymentStatus === "unpaid" ? (
        <Alert tone="error" className="mt-5">
          We could not confirm that payment. Nothing was changed and your
          booking is still unpaid.
        </Alert>
      ) : null}

      {query.payment === "error" && parcel.paymentStatus === "unpaid" ? (
        <Alert tone="error" className="mt-5">
          We could not reach the payment confirmation service. Your booking is
          saved; please try again shortly.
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
          </div>
        </div>

        <dl className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-3">
          <DetailRow label="Booked">{formatDate(parcel.createdAt)}</DetailRow>
          <DetailRow label="Estimated delivery">
            {formatDate(parcel.estimatedDeliveryDate)}
          </DetailRow>
          <DetailRow label="Delivery charge">
            {formatCurrency(parcel.charge?.total)}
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
                  {parcel.originBranch?.code} ·{" "}
                  {parcel.originBranch?.district},{" "}
                  {parcel.originBranch?.division}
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
                  {parcel.destinationBranch?.district},{" "}
                  {parcel.destinationBranch?.division}
                </p>
              </div>
            </div>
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
        </div>

        <div className="space-y-4">
          {canPay ? (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-body">
                Pay for this parcel
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Pay the delivery charge securely through SSLCommerz. If you
                close the payment page, your booking stays saved and you can
                return to pay later.
              </p>
              <div className="mt-4">
                <PaymentForm
                  parcelId={String(parcel._id)}
                  amount={parcel.charge?.total}
                />
              </div>
            </Card>
          ) : null}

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

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">
              Parcel details
            </h2>
            <dl className="mt-4 space-y-3">
              <DetailRow label="Weight">
                {formatWeight(parcel.weightKg)}
              </DetailRow>
              <DetailRow label="Payment method">
                {paymentMethodLabel(parcel.paymentMethod)}
              </DetailRow>
              <DetailRow label="Payment status">
                <Badge tone={paymentMeta.tone} capitalize={false}>
                  {paymentMeta.label}
                </Badge>
              </DetailRow>
              <DetailRow label="Current branch">
                {parcel.currentBranch?.name || "In transit"}
              </DetailRow>
              <DetailRow label="Last updated">
                {formatDateTime(parcel.updatedAt)}
              </DetailRow>
            </dl>
          </Card>

          {canCancel ? (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-body">
                Cancel parcel
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                You can cancel online until the pickup branch receives the
                parcel.
              </p>
              <div className="mt-4">
                <CancelParcelForm parcelId={String(parcel._id)} />
              </div>
            </Card>
          ) : parcel.status !== "delivered" &&
            parcel.status !== "cancelled" ? (
            <Card className="p-6">
              <h2 className="text-base font-semibold text-body">
                Cancellation closed
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                The pickup branch has already received this parcel, so it can no
                longer be cancelled online.
              </p>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
