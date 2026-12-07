import { notFound } from "next/navigation";
import OperatorForm from "@/components/admin/OperatorForm";
import UserStatusForm from "@/components/admin/UserStatusForm";
import Alert from "@/components/ui/Alert";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/format";
import { listActiveBranches } from "@/services/branch-service";
import { getOperatorById } from "@/services/user-service";

export const metadata = { title: "Operator details" };

export default async function OperatorDetailPage({ params }) {
  await requireRole("admin");

  const { id } = await params;
  const operator = await getOperatorById(id);

  if (!operator) {
    notFound();
  }

  const branches = await listActiveBranches();
  const options = branches.map((branch) => ({
    id: String(branch._id),
    name: branch.name,
    code: branch.code,
  }));
  const branchInactive = Boolean(
    operator.branch && !operator.branch.isActive,
  );

  return (
    <div>
      <PageHeader
        title={operator.name}
        description={operator.email}
        action={
          <Button href="/admin/operators" variant="secondary" size="sm">
            Back to operators
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-body">Operator details</h2>
          {branchInactive ? (
            <Alert tone="warning" className="mt-4">
              This operator&apos;s branch is inactive. Assign an active branch
              before reactivating the account.
            </Alert>
          ) : null}
          <div className="mt-5">
            <OperatorForm
              operator={{
                id: String(operator._id),
                name: operator.name,
                email: operator.email,
                phone: operator.phone || "",
                branchId: operator.branch
                  ? String(operator.branch._id)
                  : "",
              }}
              branches={options}
            />
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">Access</h2>
            <div className="mt-3">
              <Badge tone={operator.status === "active" ? "success" : "warning"}>
                {operator.status}
              </Badge>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Suspending an operator signs them out immediately and blocks their
              next request.
            </p>
            <div className="mt-4 border-t border-line pt-4">
              <UserStatusForm
                userId={String(operator._id)}
                status={operator.status}
                allowDeactivate={false}
              />
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">Record</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Branch
                </dt>
                <dd className="mt-0.5 text-body">
                  {operator.branch
                    ? `${operator.branch.name} (${operator.branch.code})`
                    : "Unassigned"}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Created
                </dt>
                <dd className="mt-0.5 text-body">
                  {formatDate(operator.createdAt)}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
