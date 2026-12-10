"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loginAction } from "@/actions/auth";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Divider from "@/components/ui/Divider";
import Field from "@/components/ui/Field";
import GoogleButton from "@/components/auth/GoogleButton";
import Input from "@/components/ui/Input";
import PasswordInput from "@/components/ui/PasswordInput";
import { useActionToast } from "@/lib/use-action-toast";

export default function LoginForm({ next = "", googleEnabled = false }) {
  const [state, formAction, pending] = useActionState(loginAction, {});
  const errors = state?.fieldErrors || {};

  useActionToast(state);

  return (
    <div className="mt-6 space-y-5">
      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <form action={formAction} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <Field label="Email" htmlFor="email" error={errors.email}>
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
        <Field label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="••••••••"
            required
            aria-invalid={Boolean(errors.password)}
          />
        </Field>
        <div className="flex justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-teal-deep transition-colors hover:text-teal"
          >
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="w-full" loading={pending}>
          {pending ? "Signing in…" : "Sign in"}
          {pending ? null : <ArrowRight size={16} strokeWidth={2} />}
        </Button>
      </form>

      {googleEnabled ? (
        <>
          <Divider />
          <GoogleButton label="Continue with Google" />
        </>
      ) : null}
    </div>
  );
}
