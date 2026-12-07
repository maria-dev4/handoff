import Link from "next/link";
import { Package } from "lucide-react";
import StatusBadge from "@/components/parcels/StatusBadge";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import Select from "@/components/ui/Select";
import {
  PARCEL_STATUSES,
  PARCEL_STATUS_META,
  paymentMethodLabel,
  paymentStatusMeta,
} from "@/config/statuses";
import { requireRole } from "@/lib/auth/current-user";
import { formatCurrency, formatDate } from "@/lib/format";
import { pageParam, stringParam } from "@/lib/query";
import { listParcels } from "@/services/parcel-service";

export const metadata = { title: "Parcel oversight" };

export default async function AdminParcelsPage({ searchParams }) {
  const user = await requireRole("admin");
  const params = await searchParams;
  const search = stringParam(params, "search");
  const statusParam = stringParam(params, "status", "all");
  const status = PARCEL_STATUSES.includes(statusParam) ? statusParam : "all";
  const methodParam = stringParam(params, "method", "all");
  const paymentMethod = ["prepaid", "cod"].includes(methodParam)
    ? methodParam
    : "all";
  const result = await listParcels(user, {
    search,
    status,
    paymentMethod,
    page: pageParam(params),
    withCustomer: true,
  });
  const filtered =
    Boolean(search) || status !== "all" || paymentMethod !== "all";

  return (
    <div>
      <PageHeader
        title="Parcel oversight"
        description="Search every parcel in the network, review its journey and cancel a non-terminal parcel when the rules allow."
      />

      <Card className="mt-6 overflow-hidden">
        <form
          method="get"
          className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center sm:px-6"
        >
          <Input
            name="search"
            type="search"
            defaultValue={search}
            placeholder="Search tracking ID, receiver or address"
            className="sm:max-w-sm"
          />
          <Select
            name="status"
            defaultValue={status}
            className="sm:w-52"
            aria-label="Filter by parcel status"
          >
            <option value="all">All statuses</option>
            {PARCEL_STATUSES.map((value) => (
              <option key={value} value={value}>
                {PARCEL_STATUS_META[value].label}
              </option>
            ))}
          </Select>
          <Select
            name="method"
            defaultValue={paymentMethod}
            className="sm:w-44"
            aria-label="Filter by payment method"
          >
            <option value="all">All payments</option>
            <option value="prepaid">Prepaid</option>
            <option value="cod">Cash on delivery</option>
          </Select>
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm">
              Filter
            </Button>
            {filtered ? (
              <Button href="/admin/parcels" variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        {result.parcels.length === 0 ? (
          <EmptyState
            icon={Package}
            title={
              filtered
                ? "No parcels match your filters"
                : "No parcels booked yet"
            }
            description={
              filtered
                ? "Try a different search term, status or payment method."
                : "Parcels will appear here as customers book deliveries."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1080px] text-left text-sm">
              <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Tracking ID</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Route</th>
                  <th className="px-4 py-3 font-medium">Receiver</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Payment</th>
                  <th className="px-4 py-3 font-medium text-right sm:px-6">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.parcels.map((parcel) => {
                  const payment = paymentStatusMeta(parcel.paymentStatus);
                  return (
                    <tr key={String(parcel._id)} className="align-top">
                      <td className="px-4 py-4 sm:px-6">
                        <Link
                          href={`/admin/parcels/${parcel._id}`}
                          className="whitespace-nowrap font-medium text-body transition-colors hover:text-teal-deep"
                        >
                          {parcel.trackingId}
                        </Link>
                        <p className="mt-0.5 whitespace-nowrap text-xs text-muted">
                          {formatDate(parcel.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-body">
                          {parcel.customer?.name || "—"}
                        </p>
                        <p className="mt-0.5 max-w-[180px] truncate text-xs text-muted">
                          {parcel.customer?.email || ""}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-body">
                          {parcel.originBranch?.district} →{" "}
                          {parcel.destinationBranch?.district}
                        </p>
                        <p className="mt-0.5 max-w-[220px] truncate text-xs text-muted">
                          {parcel.originBranch?.code} →{" "}
                          {parcel.destinationBranch?.code}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-body">{parcel.receiver?.name}</p>
                        <p className="mt-0.5 text-xs text-muted">
                          {parcel.receiver?.phone}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <StatusBadge status={parcel.status} />
                        <p className="mt-1 whitespace-nowrap text-xs text-muted">
                          ETA {formatDate(parcel.estimatedDeliveryDate)}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={payment.tone} capitalize={false}>
                          {payment.label}
                        </Badge>
                        <p className="mt-1 whitespace-nowrap text-xs text-muted">
                          {paymentMethodLabel(parcel.paymentMethod)} ·{" "}
                          {formatCurrency(
                            parcel.paymentMethod === "cod"
                              ? parcel.cod?.amountDue
                              : parcel.charge?.total,
                          )}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right sm:px-6">
                        <Button
                          href={`/admin/parcels/${parcel._id}`}
                          variant="ghost"
                          size="sm"
                        >
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={result.page}
          pages={result.pages}
          total={result.total}
          basePath="/admin/parcels"
          params={{ search, status, method: paymentMethod }}
        />
      </Card>
    </div>
  );
}
