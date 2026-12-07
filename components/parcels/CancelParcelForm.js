"use client";

import { useActionState, useState } from "react";
import { cancelParcelAction } from "@/actions/parcels";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { useActionToast } from "@/lib/use-action-toast";

export default function CancelParcelForm({ parcelId }) {
  const [state, formAction, pending] = useActionState(
    cancelParcelAction,
    {},
  );
  const [confirming, setConfirming] = useState(false);

  useActionToast(state, { refreshOnSuccess: true });

  return (
    <div>
      {state?.message && !state?.ok ? (
        <Alert tone="error" className="mb-3">
          {state.message}
        </Alert>
      ) : null}

      {confirming ? (
        <>
          <Alert tone="warning">
            Cancelling is permanent. This parcel cannot be reactivated.
          </Alert>
          <form action={formAction} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="parcelId" value={parcelId} />
            <Button type="submit" variant="danger" size="sm" loading={pending}>
              {pending ? "Cancelling…" : "Yes, cancel parcel"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setConfirming(false)}
              disabled={pending}
            >
              Keep parcel
            </Button>
          </form>
        </>
      ) : (
        <Button
          type="button"
          variant="dangerOutline"
          size="sm"
          onClick={() => setConfirming(true)}
        >
          Cancel parcel
        </Button>
      )}
    </div>
  );
}
