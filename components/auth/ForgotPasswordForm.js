"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { forgotPasswordAction } from "@/actions/auth";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import { useActionToast } from "@/lib/use-action-toast";

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    forgotPasswordAction,
    {},
  );
  const errors = state?.fieldErrors || {};

  useActionToast(state);

  return (
    <div className="mt-6 space-y-5">
      {state?.ok ? (
        <Alert tone="success">
          <p>{state.message}</p>
          {state.devResetUrl ? (
            <p className="mt-2">
              <a
                href={state.devResetUrl}
                className="font-medium underline underline-offset-2"
              >
                Open the reset link (development only)
              </a>
            </p>
          ) : null}
        </Alert>
      ) : null}

      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <form action={formAction} className="space-y-4">
        <Field
          label="Email"
          htmlFor="email"
          error={errors.email}
          hint="Enter the email you used to create your account."
        >
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            aria-invalid={Boolean(errors.email)}
          />
        </Field>
        <Button type="submit" className="w-full" loading={pending}>
          {pending ? "Sending…" : "Send reset link"}
          {pending ? null : <ArrowRight size={16} strokeWidth={2} />}
        </Button>
      </form>
    </div>
  );
}
