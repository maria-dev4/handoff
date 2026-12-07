"use client";

import { useActionState } from "react";
import { toggleBranchStatusAction } from "@/actions/admin";
import Button from "@/components/ui/Button";
import { useActionToast } from "@/lib/use-action-toast";

export default function StatusForm({ branchId, isActive }) {
  const [state, formAction, pending] = useActionState(
    toggleBranchStatusAction,
    {},
  );

  useActionToast(state, { refreshOnSuccess: true });

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="branchId" value={branchId} />
      <input type="hidden" name="isActive" value={isActive ? "false" : "true"} />
      <Button
        type="submit"
        size="sm"
        variant={isActive ? "dangerOutline" : "primary"}
        loading={pending}
      >
        {pending ? "Saving…" : isActive ? "Deactivate" : "Activate"}
      </Button>
    </form>
  );
}
