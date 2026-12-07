import Link from "next/link";
import { Banknote, Clock3, CreditCard, Package, Wallet } from "lucide-react";
import StatusBadge from "@/components/parcels/StatusBadge";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import {
  PAYMENT_OUTCOME_META,
  paymentOutcomeMeta,
} from "@/config/statuses";
import { requireRole } from "@/lib/auth/current-user";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from "@/lib/format";
import { pageParam, stringParam } from "@/lib/query";
import {
  getCustomerPaymentSummary,
  listCustomerPayments,
  listPendingPrepaidParcels,
} from "@/services/payment-service";

export const metadata = { title: "Payments" };

export default async function CustomerPaymentsPage({ searchParams }) {
  const user = await requireRole("customer");
  const params = await searchParams;
  const search = stringParam(params, "search");
  const statusParam = stringParam(params, "status", "all");
  const status = Object.keys(PAYMENT_OUTCOME_META).includes(statusParam)
    ? statusParam
    : "all";
  const summary = await getCustomerPaymentSummary(user);
  const [history, pending] = await Promise.all([
    listCustomerPayments(user, {
      search,
      status,
      page: pageParam(params),
    }),
    listPendingPrepaidParcels(user, {
      page: stringParam(params, "pendingPage", "1"),
    }),
  ]);
  const filtered = Boolean(search) || status !== "all";

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Track online payments, finish a pending prepaid booking and review the cash collected on delivered parcels."
        action={
          <Button href="/dashboard/parcels" variant="secondary">
            <Package size={16} strokeWidth={1.75} />
            My parcels
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Paid online"
          value={formatCurrency(summary.paid)}
          description={`${summary.paidCount} validated ${
            summary.paidCount === 1 ? "payment" : "payments"
          }`}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          label="Pending prepaid"
          value={formatCurrency(summary.pending)}
          description={`${summary.pendingCount} ${
            summary.pendingCount === 1 ? "booking" : "bookings"
          } waiting for payment`}
          icon={Clock3}
          tone="warning"
        />
        <StatCard
          label="COD collected"
          value={formatCurrency(summary.codCollected)}
          description="Cash paid on delivered parcels"
          icon={Banknote}
        />
      </div>

      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-col gap-1 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-semibold text-body">
              Pending prepaid bookings
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              These parcels stay booked while the online charge is unpaid.
            </p>
          </div>
          <Badge tone="warning">{pending.total}</Badge>
        </div>

        {pending.parcels.length === 0 ? (
          <EmptyState
            icon={Clock3}
            title="No prepaid payments pending"
            description="When a prepaid booking still needs payment, it appears here with a link to pay."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Tracking ID</th>
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Charge</th>
                  <th className="px-4 py-3 font-medium">Booked</th>
                  <th className="px-4 py-3 font-medium text-right sm:px-6">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pending.parcels.map((parcel) => (
                  <tr key={String(parcel._id)} className="align-top">
                    <td className="px-4 py-4 sm:px-6">
                      <Link
                        href={`/dashboard/parcels/${parcel._id}`}
                        className="whitespace-nowrap font-medium text-body transition-colors hover:text-teal-deep"
                      >
                        {parcel.trackingId}
                      </Link>
                    </td>
                    <td className="px-4 py-4">
                      <p className="font-medium text-body">
                        {parcel.originBranch?.district} →{" "}
                        {parcel.destinationBranch?.district}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {parcel.originBranch?.code} →{" "}
                        {parcel.destinationBranch?.code}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={parcel.status} />
                    </td>
                    <td className="px-4 py-4 font-medium text-body">
                      {formatCurrency(parcel.charge?.total)}
                    </td>
                    <td className="px-4 py-4 text-muted">
                      {formatDate(parcel.createdAt)}
                    </td>
                    <td className="px-4 py-4 text-right sm:px-6">
                      <Button
                        href={`/dashboard/parcels/${parcel._id}`}
                        size="sm"
                      >
                        Pay now
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={pending.page}
          pages={pending.pages}
          total={pending.total}
          basePath="/dashboard/payments"
          params={{ search, status }}
          pageKey="pendingPage"
        />
      </Card>

      <Card className="mt-4 overflow-hidden">
        <div className="border-b border-line p-4 sm:px-6">
          <div className="flex items-center gap-2">
            <CreditCard size={17} strokeWidth={1.75} className="text-teal-deep" />
            <h2 className="text-base font-semibold text-body">
              Payment history
            </h2>
          </div>
          <form
            method="get"
            className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center"
          >
            <Input
              name="search"
              type="search"
              defaultValue={search}
              placeholder="Search transaction ID or tracking ID"
              className="sm:max-w-sm"
            />
            <Select
              name="status"
              defaultValue={status}
              className="sm:w-44"
              aria-label="Filter by payment outcome"
            >
              <option value="all">All outcomes</option>
              {Object.entries(PAYMENT_OUTCOME_META).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </Select>
            <div className="flex items-center gap-2">
              <Button type="submit" size="sm">
                Filter
              </Button>
              {filtered ? (
                <Button
                  href="/dashboard/payments"
                  variant="ghost"
                  size="sm"
                >
                  Reset
                </Button>
              ) : null}
            </div>
          </form>
        </div>

        {history.payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title={
              filtered
                ? "No payments match your filters"
                : "No payments yet"
            }
            description={
              filtered
                ? "Try a different transaction ID, tracking ID or outcome."
                : "Online payment attempts appear here after you pay for a prepaid parcel."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Transaction</th>
                  <th className="px-4 py-3 font-medium">Parcel</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Outcome</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium text-right sm:px-6">
                    Paid
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {history.payments.map((payment) => {
                  const outcome = paymentOutcomeMeta(payment.status);
                  return (
                    <tr key={String(payment._id)} className="align-top">
                      <td className="px-4 py-4 sm:px-6">
                        <p className="whitespace-nowrap font-medium text-body">
                          {payment.tranId}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          {payment.provider}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        {payment.parcel ? (
                          <Link
                            href={`/dashboard/parcels/${payment.parcel._id}`}
                            className="whitespace-nowrap font-medium text-body transition-colors hover:text-teal-deep"
                          >
                            {payment.parcel.trackingId}
                          </Link>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                        <p className="mt-0.5 text-xs text-muted">
                          {payment.parcel?.status || ""}
                        </p>
                      </td>
                      <td className="px-4 py-4 font-medium text-body">
                        {formatCurrency(payment.amount)}
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={outcome.tone} capitalize={false}>
                          {outcome.label}
                        </Badge>
                        {payment.failureReason ? (
                          <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-muted">
                            {payment.failureReason}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-muted">
                        {formatDateTime(payment.createdAt)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-right text-muted sm:px-6">
                        {payment.paidAt ? formatDateTime(payment.paidAt) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={history.page}
          pages={history.pages}
          total={history.total}
          basePath="/dashboard/payments"
          params={{ search, status }}
        />
      </Card>
    </div>
  );
}
