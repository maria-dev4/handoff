"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { createOperatorAction, updateOperatorAction } from "@/actions/admin";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { useActionToast } from "@/lib/use-action-toast";

export default function OperatorForm({ operator = null, branches = [] }) {
  const editing = Boolean(operator);
  const [state, formAction, pending] = useActionState(
    editing ? updateOperatorAction : createOperatorAction,
    {},
  );
  const errors = state?.fieldErrors || {};

  useActionToast(state);

  return (
    <form action={formAction} className="space-y-5">
      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      {editing ? (
        <input type="hidden" name="operatorId" value={operator.id} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            name="name"
            defaultValue={operator?.name || ""}
            placeholder="Tanvir Hasan"
            autoComplete="name"
            maxLength={80}
            required
            aria-invalid={Boolean(errors.name)}
          />
        </Field>

        {editing ? (
          <Field label="Email" htmlFor="email" hint="Email cannot be changed.">
            <Input
              id="email"
              name="email"
              type="email"
              value={operator.email}
              readOnly
              disabled
            />
          </Field>
        ) : (
          <Field label="Email" htmlFor="email" error={errors.email}>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="operator@banglaexpress.test"
              autoComplete="email"
              maxLength={254}
              required
              aria-invalid={Boolean(errors.email)}
            />
          </Field>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Phone"
          htmlFor="phone"
          error={errors.phone}
          hint="Optional. Use a Bangladeshi mobile number."
        >
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={operator?.phone || ""}
            placeholder="01712345678"
            maxLength={20}
            aria-invalid={Boolean(errors.phone)}
          />
        </Field>

        {editing ? null : (
          <Field
            label="Temporary password"
            htmlFor="password"
            error={errors.password}
            hint="8+ characters, with a letter and a number."
          >
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              required
              aria-invalid={Boolean(errors.password)}
            />
          </Field>
        )}
      </div>

      <Field
        label="Assigned branch"
        htmlFor="branchId"
        error={errors.branchId}
        hint="Operators can belong to one active branch at a time."
      >
        <Select
          id="branchId"
          name="branchId"
          defaultValue={operator?.branchId || ""}
          required
          aria-invalid={Boolean(errors.branchId)}
        >
          <option value="">Select a branch</option>
          {branches.map((branch) => (
            <option key={branch.id} value={branch.id}>
              {branch.name} ({branch.code})
            </option>
          ))}
        </Select>
      </Field>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Button type="submit" loading={pending}>
          {pending ? "Saving…" : editing ? "Save changes" : "Create operator"}
          <Save size={16} strokeWidth={2} />
        </Button>
        <Button href="/admin/operators" variant="ghost">
          Cancel
        </Button>
      </div>
    </form>
  );
}
