"use client";

import { useActionState } from "react";
import { ShieldCheck } from "lucide-react";
import { initiatePaymentAction } from "@/actions/payments";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { formatCurrency } from "@/lib/format";
import { useActionToast } from "@/lib/use-action-toast";

export default function PaymentForm({ parcelId, amount }) {
  const [state, formAction, pending] = useActionState(
    initiatePaymentAction,
    {},
  );

  useActionToast(state);

  return (
    <div>
      {state?.message && !state?.ok ? (
        <Alert tone="error" className="mb-3">
          {state.message}
        </Alert>
      ) : null}

      <form action={formAction}>
        <input type="hidden" name="parcelId" value={parcelId} />
        <Button type="submit" className="w-full" loading={pending}>
          <ShieldCheck size={16} strokeWidth={2} />
          {pending
            ? "Starting payment…"
            : `Pay ${formatCurrency(amount)} securely`}
        </Button>
      </form>
    </div>
  );
}
