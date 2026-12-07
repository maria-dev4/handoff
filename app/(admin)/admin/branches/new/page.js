import BranchForm from "@/components/admin/BranchForm";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/ui/PageHeader";
import { requireRole } from "@/lib/auth/current-user";

export const metadata = { title: "Add branch" };

export default async function NewBranchPage() {
  await requireRole("admin");

  return (
    <div>
      <PageHeader
        title="Add branch"
        description="Create a branch in the Bangla Express network. You can change its availability at any time."
        action={
          <Button href="/admin/branches" variant="secondary" size="sm">
            Back to branches
          </Button>
        }
      />

      <Card className="mt-6 max-w-3xl p-6">
        <BranchForm />
      </Card>
    </div>
  );
}
