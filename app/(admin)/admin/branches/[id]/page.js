import { notFound } from "next/navigation";
import BranchForm from "@/components/admin/BranchForm";
import StatusForm from "@/components/admin/StatusForm";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";
import { formatDate, formatDateTime } from "@/lib/format";
import { getBranchById } from "@/services/branch-service";

export const metadata = { title: "Branch details" };

export default async function BranchDetailPage({ params }) {
  await requireRole("admin");

  const { id } = await params;
  const branch = await getBranchById(id);

  if (!branch) {
    notFound();
  }

  return (
    <div>
      <PageHeader
        title={branch.name}
        description={`${branch.code} · ${branch.district}, ${branch.division}`}
        action={
          <Button href="/admin/branches" variant="secondary" size="sm">
            Back to branches
          </Button>
        }
      />

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-body">Branch details</h2>
          <div className="mt-5">
            <BranchForm
              branch={{
                id: String(branch._id),
                name: branch.name,
                code: branch.code,
                division: branch.division,
                district: branch.district,
                address: branch.address,
                phone: branch.phone,
                lat: branch.location?.lat ?? "",
                lng: branch.location?.lng ?? "",
                isActive: branch.isActive,
              }}
            />
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">Availability</h2>
            <div className="mt-3">
              <Badge tone={branch.isActive ? "success" : "neutral"}>
                {branch.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {branch.isActive
                ? "This branch can be chosen for bookings and operator assignments."
                : "This branch is hidden from bookings and cannot receive new operators."}
            </p>
            <div className="mt-4 border-t border-line pt-4">
              <StatusForm
                branchId={String(branch._id)}
                isActive={branch.isActive}
              />
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-base font-semibold text-body">Record</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Created
                </dt>
                <dd className="mt-0.5 text-body">
                  {formatDate(branch.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                  Last updated
                </dt>
                <dd className="mt-0.5 text-body">
                  {formatDateTime(branch.updatedAt)}
                </dd>
              </div>
              {branch.location?.lat != null && branch.location?.lng != null ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-muted">
                    Coordinates
                  </dt>
                  <dd className="mt-0.5 text-body">
                    {branch.location.lat}, {branch.location.lng}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Card>
        </div>
      </div>
    </div>
  );
}
