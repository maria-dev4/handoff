"use client";

import { useActionState } from "react";
import { toggleBranchStatusAction } from "@/actions/admin";
import Button from "@/components/ui/Button";

export default function StatusForm({ branchId, isActive }) {
  const [state, formAction, pending] = useActionState(
    toggleBranchStatusAction,
    {},
  );

  return (
    <form action={formAction} className="flex flex-col items-start gap-1">
      <input type="hidden" name="branchId" value={branchId} />
      <input type="hidden" name="isActive" value={isActive ? "false" : "true"} />
      <Button
        type="submit"
        size="sm"
        variant={isActive ? "outline" : "primary"}
        className={isActive ? "text-danger hover:bg-status-failed" : undefined}
        disabled={pending}
      >
        {pending ? "Saving…" : isActive ? "Deactivate" : "Activate"}
      </Button>
      {state?.message && !state?.ok ? (
        <p className="text-xs text-danger">{state.message}</p>
      ) : null}
      {state?.ok ? (
        <p className="text-xs text-teal-deep">{state.message}</p>
      ) : null}
    </form>
  );
}
