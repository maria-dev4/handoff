import { Building2 } from "lucide-react";
import ParcelForm from "@/components/parcels/ParcelForm";
import Alert from "@/components/ui/Alert";
import Card from "@/components/ui/Card";
import EmptyState from "@/components/ui/EmptyState";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";
import { listActiveBranches } from "@/services/branch-service";

export const metadata = { title: "Book a parcel" };

export default async function NewParcelPage() {
  await requireRole("customer");

  const branches = await listActiveBranches();
  const options = branches.map((branch) => ({
    id: String(branch._id),
    name: branch.name,
    code: branch.code,
    district: branch.district,
    division: branch.division,
  }));

  return (
    <div>
      <PageHeader
        title="Book a parcel"
        description="Choose active branches, enter the receiver details and see the delivery charge before you book."
      />

      <div className="mt-6">
        {options.length === 0 ? (
          <>
            <Alert tone="warning" className="mb-4">
              No active branches are available right now. Bookings are paused
              until an administrator activates a branch.
            </Alert>
            <Card>
              <EmptyState
                icon={Building2}
                title="Bookings are temporarily unavailable"
                description="An administrator needs to activate at least one branch before parcels can be booked."
              />
            </Card>
          </>
        ) : (
          <ParcelForm branches={options} />
        )}
      </div>
    </div>
  );
}
