"use client";

import { useActionState } from "react";
import { setUserStatusAction } from "@/actions/admin";
import Button from "@/components/ui/Button";

export default function UserStatusForm({
  userId,
  status,
  allowDeactivate = true,
}) {
  const [state, formAction, pending] = useActionState(
    setUserStatusAction,
    {},
  );

  return (
    <form action={formAction} className="flex flex-col items-end gap-1">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex flex-wrap justify-end gap-1.5">
        {status !== "active" ? (
          <Button
            type="submit"
            name="status"
            value="active"
            size="sm"
            disabled={pending}
          >
            Reactivate
          </Button>
        ) : null}

        {status === "active" ? (
          <Button
            type="submit"
            name="status"
            value="suspended"
            size="sm"
            variant="outline"
            disabled={pending}
          >
            Suspend
          </Button>
        ) : null}

        {allowDeactivate && status !== "deactivated" ? (
          <Button
            type="submit"
            name="status"
            value="deactivated"
            size="sm"
            variant="ghost"
            className="text-danger hover:bg-status-failed"
            disabled={pending}
          >
            Deactivate
          </Button>
        ) : null}
      </div>
      {state?.message && !state?.ok ? (
        <p className="text-xs text-danger">{state.message}</p>
      ) : null}
      {state?.ok ? (
        <p className="text-xs text-teal-deep">{state.message}</p>
      ) : null}
    </form>
  );
}
