"use client";

import { useActionState } from "react";
import { setUserStatusAction } from "@/actions/admin";
import Button from "@/components/ui/Button";
import { useActionToast } from "@/lib/use-action-toast";

export default function UserStatusForm({
  userId,
  status,
  allowDeactivate = true,
}) {
  const [state, formAction, pending] = useActionState(
    setUserStatusAction,
    {},
  );

  useActionToast(state, { refreshOnSuccess: true });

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
            loading={pending}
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
            variant="dangerOutline"
            loading={pending}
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
            variant="dangerOutline"
            loading={pending}
          >
            Deactivate
          </Button>
        ) : null}
      </div>
    </form>
  );
}
