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
  paymentStatusMeta,
} from "@/config/statuses";
import { requireRole } from "@/lib/auth/current-user";
import { formatCurrency, formatDate } from "@/lib/format";
import { pageParam, stringParam } from "@/lib/query";
import {
  OPERATOR_TABS,
  listOperatorParcels,
} from "@/services/operator-service";

export const metadata = { title: "Parcel desk" };

function tabHref(key) {
  return key === "at_branch" ? "/operator/parcels" : `/operator/parcels?tab=${key}`;
}

export default async function OperatorParcelsPage({ searchParams }) {
  const user = await requireRole("operator");
  const params = await searchParams;
  const tabParam = stringParam(params, "tab", "at_branch");
  const tab = OPERATOR_TABS.some((item) => item.key === tabParam)
    ? tabParam
    : "at_branch";
  const search = stringParam(params, "search");
  const statusParam = stringParam(params, "status", "all");
  const status = PARCEL_STATUSES.includes(statusParam) ? statusParam : "all";
  const result = await listOperatorParcels(user, {
    tab,
    search,
    status,
    page: pageParam(params),
  });
  const filtered = Boolean(search) || status !== "all";
  const activeTab = OPERATOR_TABS.find((item) => item.key === tab);

  return (
    <div>
      <PageHeader
        title="Parcel desk"
        description={
          user.branch
            ? `Parcels connected to ${user.branch.name} (${user.branch.code}).`
            : "Parcels connected to your branch."
        }
        action={
          <Button href="/operator" variant="secondary" size="sm">
            Branch overview
          </Button>
        }
      />

      <div className="mt-6 flex flex-wrap gap-2">
        {OPERATOR_TABS.map((item) => (
          <Link
            key={item.key}
            href={tabHref(item.key)}
            className={
              item.key === tab
                ? "focus-ring rounded-lg bg-charcoal px-3 py-2 text-sm font-medium text-white"
                : "focus-ring rounded-lg border border-line bg-card px-3 py-2 text-sm font-medium text-body transition-colors hover:bg-page"
            }
          >
            {item.label}
          </Link>
        ))}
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
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm">
              Filter
            </Button>
            {filtered ? (
              <Button
                href={tabHref(tab)}
                variant="ghost"
                size="sm"
              >
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        {result.parcels.length === 0 ? (
          <EmptyState
            icon={Package}
            title={`Nothing in ${activeTab.label.toLowerCase()}`}
            description={
              filtered
                ? "Try a different search term or status."
                : "Parcels will appear here as they move through your branch."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Tracking ID</th>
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
                          href={`/operator/parcels/${parcel._id}`}
                          className="whitespace-nowrap font-medium text-body transition-colors hover:text-teal-deep"
                        >
                          {parcel.trackingId}
                        </Link>
                        <p className="mt-0.5 whitespace-nowrap text-xs text-muted">
                          {formatDate(parcel.createdAt)}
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
                          {parcel.paymentMethod === "cod"
                            ? `COD ${formatCurrency(parcel.cod?.amountDue)}`
                            : formatCurrency(parcel.charge?.total)}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right sm:px-6">
                        <Button
                          href={`/operator/parcels/${parcel._id}`}
                          variant="ghost"
                          size="sm"
                        >
                          Open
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
          basePath="/operator/parcels"
          params={{ tab, search, status }}
        />
      </Card>
    </div>
  );
}
