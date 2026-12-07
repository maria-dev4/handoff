"use client";

import { useActionState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Inbox,
  PackageCheck,
  RotateCcw,
  Send,
  Truck,
} from "lucide-react";
import { operatorTransitionAction } from "@/actions/operator";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import { useActionToast } from "@/lib/use-action-toast";

const ICONS = {
  receive_at_origin: PackageCheck,
  dispatch: Truck,
  dispatch_local: Send,
  receive_incoming: Inbox,
  send_out_for_delivery: Send,
  deliver: CheckCircle2,
  retry: RotateCcw,
};

export default function TransitionButton({
  parcelId,
  action,
  label,
  variant = "primary",
  hint,
}) {
  const [state, formAction, pending] = useActionState(
    operatorTransitionAction,
    {},
  );
  const Icon = ICONS[action] || ArrowRight;

  useActionToast(state, { refreshOnSuccess: true });

  return (
    <div>
      {state?.message && !state?.ok ? (
        <Alert tone="error" className="mb-2">
          {state.message}
        </Alert>
      ) : null}

      <form action={formAction}>
        <input type="hidden" name="parcelId" value={parcelId} />
        <input type="hidden" name="action" value={action} />
        <Button
          type="submit"
          variant={variant}
          className="w-full"
          loading={pending}
        >
          <Icon size={16} strokeWidth={2} />
          {pending ? "Updating…" : label}
        </Button>
      </form>

      {hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
