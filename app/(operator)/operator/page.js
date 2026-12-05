import { Building2, ClipboardList } from "lucide-react";
import Alert from "@/components/ui/Alert";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";
import { formatDate } from "@/lib/format";

export const metadata = { title: "Operator overview" };

export default async function OperatorOverviewPage() {
  const user = await requireRole("operator");
  const branch = user.branch;

  return (
    <div>
      <PageHeader
        title="Branch workspace"
        description="Receive, dispatch and deliver parcels connected to your branch."
      />

      {!branch ? (
        <Alert tone="error" className="mt-6">
          Your account is not assigned to a branch. Ask an administrator to
          assign one before handling parcels.
        </Alert>
      ) : null}

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-body">Your branch</h2>
          {branch ? (
            <div className="mt-5 flex items-start gap-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-tint text-teal-deep">
                <Building2 size={20} strokeWidth={1.75} />
              </span>
              <div>
                <p className="text-lg font-semibold text-body">
                  {branch.name}
                </p>
                <p className="text-sm text-muted">
                  Branch code {branch.code}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted">
              No branch has been assigned to your account yet.
            </p>
          )}

          <div className="mt-6 flex gap-3 rounded-lg border border-line bg-page p-4">
            <ClipboardList
              size={18}
              strokeWidth={1.75}
              className="mt-0.5 shrink-0 text-teal-deep"
            />
            <p className="text-sm leading-relaxed text-muted">
              Parcel queues and branch actions will appear here once parcels
              are booked into the network.
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-base font-semibold text-body">Account</h2>
          <dl className="mt-5 space-y-4">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Name
              </dt>
              <dd className="mt-1 text-sm text-body">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Email
              </dt>
              <dd className="mt-1 break-all text-sm text-body">{user.email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                Since
              </dt>
              <dd className="mt-1 text-sm text-body">
                {formatDate(user.createdAt)}
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
