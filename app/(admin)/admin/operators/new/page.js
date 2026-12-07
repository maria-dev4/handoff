import OperatorForm from "@/components/admin/OperatorForm";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";
import { listActiveBranches } from "@/services/branch-service";

export const metadata = { title: "Add operator" };

export default async function NewOperatorPage() {
  await requireRole("admin");

  const branches = await listActiveBranches();
  const options = branches.map((branch) => ({
    id: String(branch._id),
    name: branch.name,
    code: branch.code,
  }));

  return (
    <div>
      <PageHeader
        title="Add operator"
        description="Operators can only be created by an administrator and must belong to one active branch."
        action={
          <Button href="/admin/operators" variant="secondary" size="sm">
            Back to operators
          </Button>
        }
      />

      {options.length === 0 ? (
        <Card className="mt-6 max-w-3xl p-6">
          <Alert tone="warning">
            There are no active branches yet. Create and activate a branch before
            adding operators.
          </Alert>
          <div className="mt-4">
            <Button href="/admin/branches/new">Add branch</Button>
          </div>
        </Card>
      ) : (
        <Card className="mt-6 max-w-3xl p-6">
          <OperatorForm branches={options} />
        </Card>
      )}
    </div>
  );
}
