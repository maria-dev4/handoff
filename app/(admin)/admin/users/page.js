import { Users } from "lucide-react";
import UserStatusForm from "@/components/admin/UserStatusForm";
import Avatar from "@/components/ui/Avatar";
import Badge, { roleTone, statusTone } from "@/components/ui/Badge";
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
import { ROLES, ROLE_LABEL } from "@/lib/roles";
import { listUsers } from "@/services/user-service";

export const metadata = { title: "Users" };

export default async function UsersPage({ searchParams }) {
  const self = await requireRole("admin");

  const params = await searchParams;
  const search = stringParam(params, "search");
  const roleParam = stringParam(params, "role", "all");
  const statusParam = stringParam(params, "status", "all");
  const role = Object.values(ROLES).includes(roleParam) ? roleParam : "all";
  const status = ["active", "suspended", "deactivated"].includes(statusParam)
    ? statusParam
    : "all";
  const result = await listUsers({
    search,
    role,
    status,
    page: pageParam(params),
  });
  const filtered = Boolean(search) || role !== "all" || status !== "all";

  return (
    <div>
      <PageHeader
        title="Users"
        description="Search every account, review roles and control who can sign in."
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
            placeholder="Search by name, email or phone"
            className="sm:max-w-xs"
          />
          <Select
            name="role"
            defaultValue={role}
            className="sm:w-40"
            aria-label="Filter by role"
          >
            <option value="all">All roles</option>
            <option value="customer">Customers</option>
            <option value="operator">Operators</option>
            <option value="admin">Administrators</option>
          </Select>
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
              <Button href="/admin/users" variant="ghost" size="sm">
                Reset
              </Button>
            ) : null}
          </div>
        </form>

        {result.users.length === 0 ? (
          <EmptyState
            icon={Users}
            title={filtered ? "No users match your filters" : "No users yet"}
            description={
              filtered
                ? "Try a different search term, role or status."
                : "Customers appear here when they create an account."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-page/70 text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium sm:px-6">User</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Phone</th>
                  <th className="px-4 py-3 font-medium">Joined</th>
                  <th className="px-4 py-3 font-medium text-right sm:px-6">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {result.users.map((user) => {
                  const isSelf = String(user._id) === String(self._id);
                  return (
                    <tr key={String(user._id)} className="align-top">
                      <td className="px-4 py-4 sm:px-6">
                        <div className="flex items-start gap-3">
                          <Avatar name={user.name} size={32} />
                          <div className="min-w-0">
                            <p className="font-medium text-body">{user.name}</p>
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {user.email}
                            </p>
                            {user.role === "operator" && user.branch ? (
                              <p className="mt-0.5 text-xs text-muted">
                                {user.branch.name} ({user.branch.code})
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={roleTone(user.role)}>
                          {ROLE_LABEL[user.role] || user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={statusTone(user.status)}>
                          {user.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-4 text-muted">
                        {user.phone || "—"}
                      </td>
                      <td className="px-4 py-4 text-muted">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-4 sm:px-6">
                        <div className="flex justify-end">
                          {user.role === "admin" ? (
                            <span className="text-xs text-muted">Protected</span>
                          ) : isSelf ? (
                            <span className="text-xs text-muted">
                              Your account
                            </span>
                          ) : (
                            <UserStatusForm
                              userId={String(user._id)}
                              status={user.status}
                            />
                          )}
                        </div>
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
          basePath="/admin/users"
          params={{ search, role, status }}
        />
      </Card>
    </div>
  );
}
