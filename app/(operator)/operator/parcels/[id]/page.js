import { notFound } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Banknote,
  MapPin,
  Package,
  Phone,
  UserRound,
} from "lucide-react";
import ChargeSummary from "@/components/parcels/ChargeSummary";
import StatusBadge from "@/components/parcels/StatusBadge";
import CodCollectionForm from "@/components/operator/CodCollectionForm";
import FailDeliveryForm from "@/components/operator/FailDeliveryForm";
import TransitionButton from "@/components/operator/TransitionButton";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import {
  FAILURE_REASON_LABELS,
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
import { canCollectCod } from "@/services/cod-service";
import { getParcelForActor } from "@/services/parcel-service";
import { availableTransitions } from "@/services/parcel-transitions";

export const metadata = { title: "Parcel workflow" };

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

export default async function OperatorParcelDetailPage({ params }) {
  const user = await requireRole("operator");
  const { id } = await params;

  let result;

  try {
    result = await getParcelForActor(user, id);
  } catch (error) {
    if (error instanceof AppError && [403, 404].includes(error.status)) {
      notFound();
    }
    throw error;
  }

  const { parcel, events } = result;
  const actions = availableTransitions(user, parcel);
  const actionKeys = new Set(actions.map((action) => action.action));
  const paymentMeta = paymentStatusMeta(parcel.paymentStatus);
  const isCod = parcel.paymentMethod === "cod";
  const codDue = Number(parcel.cod?.amountDue || 0);
  const codCollected = Number(parcel.cod?.collected || 0);
  const codCovered =
    codDue <= 0 || (Boolean(parcel.cod?.collectedAt) && codCollected >= codDue);
  const canCollect = canCollectCod(user, parcel);
  const isTerminal = ["delivered", "cancelled"].includes(parcel.status);
  const awaitingPrepaid =
    parcel.status === "out_for_delivery" &&
    parcel.paymentMethod === "prepaid" &&
    parcel.paymentStatus !== "paid";
  const workflowActions = actions.filter((action) => action.action !== "fail");
  const canReportFailure = actionKeys.has("fail");
  const failure = parcel.failure;

  return (
    <div>
      <PageHeader
        title={`Parcel ${parcel.trackingId}`}
        description={`${parcel.originBranch?.name} → ${parcel.destinationBranch?.name} · Currently ${
          parcel.currentBranch?.name || "in transit"
        }`}
        action={
          <Button href="/operator/parcels" variant="secondary" size="sm">
            Back to parcel desk
          </Button>
        }
      />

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
              <Badge tone={codCovered ? "success" : "warning"} capitalize={false}>
                {codCovered ? "Cash collected" : "Cash due"}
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
          {failure ? (
            <Card className="border-status-failed/40 p-6">
              <div className="flex items-center gap-2 text-status-failed-ink">
                <AlertTriangle size={17} strokeWidth={2} />
                <h2 className="text-base font-semibold">Failed delivery</h2>
              </div>
              <p className="mt-2 text-sm text-body">
                {FAILURE_REASON_LABELS[failure.reason] || failure.reason}
              </p>
              {failure.note ? (
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {failure.note}
                </p>
              ) : null}
            </Card>
          ) : null}

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">Workflow</h2>

            {isTerminal ? (
              <p className="mt-2 text-sm leading-relaxed text-muted">
                This parcel is {parcel.status}. No further workflow actions are
                available.
              </p>
            ) : workflowActions.length === 0 ? (
              <p className="mt-2 text-sm leading-relaxed text-muted">
                No workflow actions are available for your branch right now.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {workflowActions.map((action) => (
                  <TransitionButton
                    key={action.action}
                    parcelId={String(parcel._id)}
                    action={action.action}
                    label={action.label}
                  />
                ))}
              </div>
            )}

            {awaitingPrepaid ? (
              <Alert tone="warning" className="mt-4">
                The customer has not paid the prepaid charge yet. Delivery stays
                blocked until the payment is confirmed.
              </Alert>
            ) : null}

            {isCod &&
            parcel.status === "out_for_delivery" &&
            !codCovered ? (
              <Alert tone="info" className="mt-4">
                Record the cash collected in the COD card to unlock the delivery
                action.
              </Alert>
            ) : null}

            {actionKeys.has("retry") ? (
              <p className="mt-3 text-xs text-muted">
                After a retry, the parcel returns to out for delivery.
              </p>
            ) : null}
          </Card>

          {isCod ? (
            <Card className="p-6">
              <div className="flex items-center gap-2">
                <Banknote size={17} strokeWidth={1.75} className="text-teal-deep" />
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
                <DetailRow label="Product amount">
                  {formatCurrency(parcel.productAmount)}
                </DetailRow>
              </dl>

              {canCollect ? (
                <div className="mt-4">
                  <CodCollectionForm
                    parcelId={String(parcel._id)}
                    amountDue={codDue}
                  />
                </div>
              ) : codCovered ? (
                <Alert tone="success" className="mt-4">
                  Cash collected. The parcel can be marked delivered.
                </Alert>
              ) : (
                <p className="mt-4 text-xs leading-relaxed text-muted">
                  Cash can be recorded when the parcel is out for delivery at
                  the destination branch.
                </p>
              )}
            </Card>
          ) : null}

          {canReportFailure ? (
            <Card className="p-6">
              <div className="flex items-center gap-2">
                <AlertTriangle
                  size={17}
                  strokeWidth={1.75}
                  className="text-danger"
                />
                <h2 className="text-base font-semibold text-body">
                  Report failed delivery
                </h2>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Choose a reason. The parcel can be retried after it is marked
                failed.
              </p>
              <div className="mt-4">
                <FailDeliveryForm parcelId={String(parcel._id)} />
              </div>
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
              <DetailRow label="Last updated">
                {formatDateTime(parcel.updatedAt)}
              </DetailRow>
              <DetailRow label="Next action">
                {workflowActions.length > 0
                  ? workflowActions.map((action) => action.label).join(" or ")
                  : isTerminal
                    ? "None"
                    : "Waiting on another branch or payment"}
              </DetailRow>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
