import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  Clock3,
  CreditCard,
  Wallet,
} from "lucide-react";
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
import { formatCurrency, formatDateTime } from "@/lib/format";
import { pageParam, stringParam } from "@/lib/query";
import { listBranchOptions } from "@/services/branch-service";
import {
  getPaymentMonitoringSummary,
  listAdminCod,
  listAdminPayments,
} from "@/services/payment-service";

export const metadata = { title: "Payment monitoring" };

function tabHref(tab) {
  return tab === "cod" ? "/admin/payments?tab=cod" : "/admin/payments";
}

export default async function AdminPaymentsPage({ searchParams }) {
  const user = await requireRole("admin");
  const params = await searchParams;
  const tab = stringParam(params, "tab", "online") === "cod" ? "cod" : "online";
  const search = stringParam(params, "search");
  const statusParam = stringParam(params, "status", "all");
  const status = Object.keys(PAYMENT_OUTCOME_META).includes(statusParam)
    ? statusParam
    : "all";
  const branch = stringParam(params, "branch", "all");
  const summary = await getPaymentMonitoringSummary(user);

  const online =
    tab === "online"
      ? await listAdminPayments(user, {
          search,
          status,
          page: pageParam(params),
        })
      : null;
  const cod =
    tab === "cod"
      ? await listAdminCod(user, {
          search,
          branch,
          page: pageParam(params),
        })
      : null;
  const branches = tab === "cod" ? await listBranchOptions() : [];
  const filtered =
    Boolean(search) || (tab === "online" ? status !== "all" : branch !== "all");

  return (
    <div>
      <PageHeader
        title="Payment monitoring"
        description="Every online payment attempt and every cash amount collected on delivered parcels."
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Online paid"
          value={formatCurrency(summary.paid)}
          description={`${summary.paidCount} validated ${
            summary.paidCount === 1 ? "payment" : "payments"
          }`}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          label="Pending online"
          value={formatCurrency(summary.pending)}
          description={`${summary.pendingCount} ${
            summary.pendingCount === 1 ? "attempt" : "attempts"
          } waiting`}
          icon={Clock3}
          tone="warning"
        />
        <StatCard
          label="Failed attempts"
          value={summary.failedCount}
          description={`${summary.cancelledCount} cancelled attempts`}
          icon={AlertTriangle}
          tone="danger"
        />
        <StatCard
          label="COD collected"
          value={formatCurrency(summary.codCollected)}
          description={`${summary.codCount} delivered ${
            summary.codCount === 1 ? "parcel" : "parcels"
          }`}
          icon={Banknote}
        />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        <Link
          href={tabHref("online")}
          className={
            tab === "online"
              ? "focus-ring rounded-lg bg-charcoal px-3 py-2 text-sm font-medium text-white"
              : "focus-ring rounded-lg border border-line bg-card px-3 py-2 text-sm font-medium text-body transition-colors hover:bg-page"
          }
        >
          Online payments
        </Link>
        <Link
          href={tabHref("cod")}
          className={
            tab === "cod"
              ? "focus-ring rounded-lg bg-charcoal px-3 py-2 text-sm font-medium text-white"
              : "focus-ring rounded-lg border border-line bg-card px-3 py-2 text-sm font-medium text-body transition-colors hover:bg-page"
          }
        >
          COD collected
        </Link>
      </div>

      <Card className="mt-4 overflow-hidden">
        <form
          method="get"
          className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center sm:px-6"
        >
          <input type="hidden" name="tab" value={tab} />
          <Input
            name="search"
            type="search"
            defaultValue={search}
            placeholder={
              tab === "online"
                ? "Search transaction ID or tracking ID"
                : "Search tracking ID, receiver or phone"
            }
            className="sm:max-w-sm"
          />
          {tab === "online" ? (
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
          ) : (
            <Select
              name="branch"
              defaultValue={branch}
              className="sm:w-56"
              aria-label="Filter by branch"
            >
              <option value="all">All branches</option>
              {branches.map((item) => (
                <option key={String(item._id)} value={String(item._id)}>
                  {item.name} ({item.code})
                </option>
              ))}
            </Select>
          )}
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm">
              Filter
            </Button>
            {filtered ? (
              <Button href={tabHref(tab)} variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        {tab === "online" ? (
          online.payments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title={
                filtered
                  ? "No payments match your filters"
                  : "No online payments yet"
              }
              description={
                filtered
                  ? "Try a different transaction ID, tracking ID or outcome."
                  : "Online payment attempts appear here as customers pay for prepaid parcels."
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left text-sm">
                <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium sm:px-6">
                      Transaction
                    </th>
                    <th className="px-4 py-3 font-medium">Parcel</th>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Amount</th>
                    <th className="px-4 py-3 font-medium">Outcome</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 font-medium text-right sm:px-6">
                      Paid
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {online.payments.map((payment) => {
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
                              href={`/admin/parcels/${payment.parcel._id}`}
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
                        <td className="px-4 py-4">
                          <p className="text-body">
                            {payment.customer?.name || "—"}
                          </p>
                          <p className="mt-0.5 max-w-[180px] truncate text-xs text-muted">
                            {payment.customer?.email || ""}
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
                          {payment.paidAt
                            ? formatDateTime(payment.paidAt)
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : cod.parcels.length === 0 ? (
          <EmptyState
            icon={Banknote}
            title={
              filtered
                ? "No COD collections match your filters"
                : "No COD collections yet"
            }
            description={
              filtered
                ? "Try a different search term or branch."
                : "Cash collected on delivered parcels appears here."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Tracking ID</th>
                  <th className="px-4 py-3 font-medium">Receiver</th>
                  <th className="px-4 py-3 font-medium">Branch</th>
                  <th className="px-4 py-3 font-medium">Amount due</th>
                  <th className="px-4 py-3 font-medium">Collected</th>
                  <th className="px-4 py-3 font-medium">Collected at</th>
                  <th className="px-4 py-3 font-medium text-right sm:px-6">
                    Delivered
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cod.parcels.map((parcel) => (
                  <tr key={String(parcel._id)} className="align-top">
                    <td className="px-4 py-4 sm:px-6">
                      <Link
                        href={`/admin/parcels/${parcel._id}`}
                        className="whitespace-nowrap font-medium text-body transition-colors hover:text-teal-deep"
                      >
                        {parcel.trackingId}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">
                        {parcel.customer?.name || ""}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-body">{parcel.receiver?.name}</p>
                      <p className="mt-0.5 text-xs text-muted">
                        {parcel.receiver?.phone}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-body">
                        {parcel.destinationBranch?.name || "—"}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {parcel.destinationBranch?.code || ""}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-muted">
                      {formatCurrency(parcel.cod?.amountDue)}
                    </td>
                    <td className="px-4 py-4 font-medium text-body">
                      {formatCurrency(parcel.cod?.collected)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-muted">
                      {formatDateTime(parcel.cod?.collectedAt)}
                      <p className="mt-0.5 text-xs text-muted">
                        {parcel.cod?.collectedBy?.name || ""}
                      </p>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap text-right text-muted sm:px-6">
                      {formatDateTime(parcel.deliveredAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={tab === "online" ? online.page : cod.page}
          pages={tab === "online" ? online.pages : cod.pages}
          total={tab === "online" ? online.total : cod.total}
          basePath="/admin/payments"
          params={{ tab, search, status, branch }}
        />
      </Card>
    </div>
  );
}
