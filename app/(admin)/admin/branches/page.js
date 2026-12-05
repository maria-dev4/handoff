import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import StatusForm from "@/components/admin/StatusForm";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import Input from "@/components/ui/Input";
import PageHeader from "@/components/ui/PageHeader";
import Pagination from "@/components/ui/Pagination";
import Select from "@/components/ui/Select";
import { requireRole } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/format";
import { pageParam, stringParam } from "@/lib/query";
import { listBranches } from "@/services/branch-service";

export const metadata = { title: "Branches" };

export default async function BranchesPage({ searchParams }) {
  await requireRole("admin");

  const params = await searchParams;
  const search = stringParam(params, "search");
  const statusParam = stringParam(params, "status", "all");
  const status = ["active", "inactive"].includes(statusParam)
    ? statusParam
    : "all";
  const result = await listBranches({ search, status, page: pageParam(params) });
  const filtered = Boolean(search) || status !== "all";

  return (
    <div>
      <PageHeader
        title="Branches"
        description="Manage the branch network. Only active branches accept bookings and operator assignments."
        action={
          <Button href="/admin/branches/new">
            <Plus size={16} strokeWidth={2} />
            Add branch
          </Button>
        }
      />

      {params.created === "1" ? (
        <Alert tone="success" className="mt-5">
          Branch created.
        </Alert>
      ) : null}

      {params.updated === "1" ? (
        <Alert tone="success" className="mt-5">
          Branch details updated.
        </Alert>
      ) : null}

      <Card className="mt-6 overflow-hidden">
        <form
          method="get"
          className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center sm:px-6"
        >
          <Input
            name="search"
            type="search"
            defaultValue={search}
            placeholder="Search name, code, district or address"
            className="sm:max-w-sm"
          />
          <Select
            name="status"
            defaultValue={status}
            className="sm:w-40"
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </Select>
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm">
              Filter
            </Button>
            {filtered ? (
              <Button href="/admin/branches" variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        {result.branches.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={filtered ? "No branches match your filters" : "No branches yet"}
            description={
              filtered
                ? "Try a different search term or status."
                : "Add the first branch so customers can book and operators can be assigned."
            }
            action={
              filtered ? null : (
                <Button href="/admin/branches/new">
                  <Plus size={16} strokeWidth={2} />
                  Add branch
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Branch</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium text-right sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.branches.map((branch) => (
                  <tr key={String(branch._id)} className="align-top">
                    <td className="px-4 py-4 sm:px-6">
                      <Link
                        href={`/admin/branches/${branch._id}`}
                        className="font-medium text-body transition-colors hover:text-teal-deep"
                      >
                        {branch.name}
                      </Link>
                      <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-muted">
                        {branch.code}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <p className="text-body">
                        {branch.district}, {branch.division}
                      </p>
                      <p className="mt-0.5 max-w-[240px] truncate text-xs text-muted">
                        {branch.address}
                      </p>
                    </td>
                    <td className="px-4 py-4 text-body">{branch.phone}</td>
                    <td className="px-4 py-4">
                      <Badge tone={branch.isActive ? "success" : "neutral"}>
                        {branch.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <p className="mt-1 text-xs text-muted">
                        Added {formatDate(branch.createdAt)}
                      </p>
                    </td>
                    <td className="px-4 py-4 sm:px-6">
                      <div className="flex flex-col items-end gap-2">
                        <Button
                          href={`/admin/branches/${branch._id}`}
                          variant="ghost"
                          size="sm"
                        >
                          Edit
                        </Button>
                        <StatusForm
                          branchId={String(branch._id)}
                          isActive={branch.isActive}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <Pagination
          page={result.page}
          pages={result.pages}
          total={result.total}
          basePath="/admin/branches"
          params={{ search, status }}
        />
      </Card>
    </div>
  );
}
