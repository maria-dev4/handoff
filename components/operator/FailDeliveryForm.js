"use client";

import { useActionState } from "react";
import { AlertTriangle } from "lucide-react";
import { operatorTransitionAction } from "@/actions/operator";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import {
  FAILURE_REASONS,
  FAILURE_REASON_LABELS,
} from "@/config/statuses";
import { useActionToast } from "@/lib/use-action-toast";

export default function FailDeliveryForm({ parcelId }) {
  const [state, formAction, pending] = useActionState(
    operatorTransitionAction,
    {},
  );

  useActionToast(state, { refreshOnSuccess: true });

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="parcelId" value={parcelId} />
      <input type="hidden" name="action" value="fail" />

      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <Field
        label="Reason"
        htmlFor="fail-reason"
        error={state?.fieldErrors?.reason}
      >
        <Select id="fail-reason" name="reason" defaultValue="recipient_unavailable">
          {FAILURE_REASONS.map((reason) => (
            <option key={reason} value={reason}>
              {FAILURE_REASON_LABELS[reason]}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label="Note"
        htmlFor="fail-note"
        error={state?.fieldErrors?.note}
        hint="Required when you choose Other."
      >
        <Textarea
          id="fail-note"
          name="note"
          rows={3}
          maxLength={500}
          placeholder="What happened during the delivery attempt?"
        />
      </Field>

      <Button type="submit" variant="danger" className="w-full" loading={pending}>
        <AlertTriangle size={16} strokeWidth={2} />
        {pending ? "Saving…" : "Mark delivery failed"}
      </Button>
    </form>
  );
}
