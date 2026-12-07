"use client";

import { useActionState } from "react";
import { Banknote } from "lucide-react";
import { recordCodCollectionAction } from "@/actions/operator";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import { formatCurrency } from "@/lib/format";
import { useActionToast } from "@/lib/use-action-toast";

export default function CodCollectionForm({ parcelId, amountDue }) {
  const [state, formAction, pending] = useActionState(
    recordCodCollectionAction,
    {},
  );

  useActionToast(state, { refreshOnSuccess: true });

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="parcelId" value={parcelId} />

      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <Field
        label="Cash collected"
        htmlFor="cod-amount"
        error={state?.fieldErrors?.amountCollected}
        hint={`Amount due: ${formatCurrency(amountDue)}`}
      >
        <Input
          id="cod-amount"
          name="amountCollected"
          type="number"
          min="1"
          step="1"
          inputMode="numeric"
          defaultValue={amountDue}
          required
        />
      </Field>

      <Button type="submit" className="w-full" loading={pending}>
        <Banknote size={16} strokeWidth={2} />
        {pending ? "Recording…" : "Record cash collection"}
      </Button>
    </form>
  );
}
