"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { resetPasswordAction } from "@/actions/auth";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import { useActionToast } from "@/lib/use-action-toast";

export default function ResetPasswordForm({ token }) {
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    {},
  );
  const errors = state?.fieldErrors || {};

  useActionToast(state);

  return (
    <div className="mt-6 space-y-5">
      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="token" value={token} />
        <Field
          label="New password"
          htmlFor="password"
          error={errors.password}
          hint="8+ characters, with a letter and a number."
        >
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            required
            aria-invalid={Boolean(errors.password)}
          />
        </Field>
        <Field
          label="Confirm new password"
          htmlFor="confirmPassword"
          error={errors.confirmPassword}
        >
          <Input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            required
            aria-invalid={Boolean(errors.confirmPassword)}
          />
        </Field>
        <Button type="submit" className="w-full" loading={pending}>
          {pending ? "Updating password…" : "Update password"}
          {pending ? null : <ArrowRight size={16} strokeWidth={2} />}
        </Button>
      </form>
    </div>
  );
}
