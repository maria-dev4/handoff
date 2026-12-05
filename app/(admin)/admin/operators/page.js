import Link from "next/link";
import { Plus, UserCog } from "lucide-react";
import UserStatusForm from "@/components/admin/UserStatusForm";
import Alert from "@/components/ui/Alert";
import Badge, { statusTone } from "@/components/ui/Badge";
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
import { listUsers } from "@/services/user-service";

export const metadata = { title: "Operators" };

export default async function OperatorsPage({ searchParams }) {
  await requireRole("admin");

  const params = await searchParams;
  const search = stringParam(params, "search");
  const statusParam = stringParam(params, "status", "all");
  const status = ["active", "suspended", "deactivated"].includes(statusParam)
    ? statusParam
    : "all";
  const result = await listUsers({
    search,
    role: "operator",
    status,
    page: pageParam(params),
  });
  const filtered = Boolean(search) || status !== "all";

  return (
    <div>
      <PageHeader
        title="Operators"
        description="Create branch operators, move them between branches and control their access."
        action={
          <Button href="/admin/operators/new">
            <Plus size={16} strokeWidth={2} />
            Add operator
          </Button>
        }
      />

      {params.created === "1" ? (
        <Alert tone="success" className="mt-5">
          Operator created.
        </Alert>
      ) : null}

      {params.updated === "1" ? (
        <Alert tone="success" className="mt-5">
          Operator updated.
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
            placeholder="Search by name, email or phone"
            className="sm:max-w-sm"
          />
          <Select
            name="status"
            defaultValue={status}
            className="sm:w-44"
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="deactivated">Deactivated</option>
          </Select>
          <div className="flex items-center gap-2">
            <Button type="submit" size="sm">
              Filter
            </Button>
            {filtered ? (
              <Button href="/admin/operators" variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        {result.users.length === 0 ? (
          <EmptyState
            icon={UserCog}
            title={filtered ? "No operators match your filters" : "No operators yet"}
            description={
              filtered
                ? "Try a different search term or status."
                : "Create an operator and assign them to an active branch."
            }
            action={
              filtered ? null : (
                <Button href="/admin/operators/new">
                  <Plus size={16} strokeWidth={2} />
                  Add operator
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">Operator</th>
                  <th className="px-4 py-3 font-medium">Branch</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Added</th>
                  <th className="px-4 py-3 font-medium text-right sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.users.map((operator) => (
                  <tr key={String(operator._id)} className="align-top">
                    <td className="px-4 py-4 sm:px-6">
                      <Link
                        href={`/admin/operators/${operator._id}`}
                        className="font-medium text-body transition-colors hover:text-teal-deep"
                      >
                        {operator.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">
                        {operator.email}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      {operator.branch ? (
                        <div>
                          <p className="text-body">{operator.branch.name}</p>
                          <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-muted">
                            {operator.branch.code}
                          </p>
                          {!operator.branch.isActive ? (
                            <Badge tone="warning" className="mt-1">
                              Branch inactive
                            </Badge>
                          ) : null}
                        </div>
                      ) : (
                        <span className="text-muted">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <Badge tone={statusTone(operator.status)}>
                        {operator.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-4 text-muted">
                      {formatDate(operator.createdAt)}
                    </td>
                    <td className="px-4 py-4 sm:px-6">
                      <div className="flex flex-col items-end gap-2">
                        <Button
                          href={`/admin/operators/${operator._id}`}
                          variant="ghost"
                          size="sm"
                        >
                          Edit
                        </Button>
                        <UserStatusForm
                          userId={String(operator._id)}
                          status={operator.status}
                          allowDeactivate={false}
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
          basePath="/admin/operators"
          params={{ search, status }}
        />
      </Card>
    </div>
  );
}
