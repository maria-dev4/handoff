"use client";

import { useActionState } from "react";
import { ArrowRight } from "lucide-react";
import { signupAction } from "@/actions/auth";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Divider from "@/components/ui/Divider";
import Field from "@/components/ui/Field";
import GoogleButton from "@/components/auth/GoogleButton";
import Input from "@/components/ui/Input";
import PasswordInput from "@/components/ui/PasswordInput";
import { useActionToast } from "@/lib/use-action-toast";

export default function SignupForm({ googleEnabled = false }) {
  const [state, formAction, pending] = useActionState(signupAction, {});
  const errors = state?.fieldErrors || {};
  const values = state?.values || {};

  useActionToast(state);

  return (
    <div className="mt-6 space-y-5">
      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <form action={formAction} className="space-y-4">
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Enter your name"
            defaultValue={values.name ?? ""}
            required
            aria-invalid={Boolean(errors.name)}
          />
        </Field>
        <Field label="Email" htmlFor="email" error={errors.email}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            defaultValue={values.email ?? ""}
            required
            aria-invalid={Boolean(errors.email)}
          />
        </Field>
        <Field
          label="Mobile number"
          htmlFor="phone"
          error={errors.phone}
          hint="Used by branch staff to contact you about your parcel."
        >
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Your example phone number"
            pattern="[0-9]{11}"
            defaultValue={values.phone ?? ""}
            required
            aria-invalid={Boolean(errors.phone)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Password"
            htmlFor="password"
            error={errors.password}
            hint="8+ characters, with a letter and a number."
          >
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder="••••••••"
              required
              aria-invalid={Boolean(errors.password)}
            />
          </Field>
          <Field
            label="Confirm password"
            htmlFor="confirmPassword"
            error={errors.confirmPassword}
          >
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="••••••••"
              required
              aria-invalid={Boolean(errors.confirmPassword)}
            />
          </Field>
        </div>
        <Button type="submit" className="w-full" loading={pending}>
          {pending ? "Creating account…" : "Create account"}
          {pending ? null : <ArrowRight size={16} strokeWidth={2} />}
        </Button>
      </form>

      {googleEnabled ? (
        <>
          <Divider />
          <GoogleButton label="Sign up with Google" />
        </>
      ) : null}
    </div>
  );
}
