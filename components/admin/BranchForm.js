"use client";

import { useActionState, useState } from "react";
import { Save } from "lucide-react";
import { createBranchAction, updateBranchAction } from "@/actions/admin";
import Alert from "@/components/ui/Alert";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import { DIVISIONS, DISTRICTS_BY_DIVISION } from "@/config/locations";
import { useActionToast } from "@/lib/use-action-toast";

export default function BranchForm({ branch = null }) {
  const editing = Boolean(branch);
  const [state, formAction, pending] = useActionState(
    editing ? updateBranchAction : createBranchAction,
    {},
  );
  const [division, setDivision] = useState(branch?.division || "Dhaka");
  const errors = state?.fieldErrors || {};
  const districts = DISTRICTS_BY_DIVISION[division] || [];

  useActionToast(state);

  return (
    <form action={formAction} className="space-y-5">
      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      {editing ? (
        <input type="hidden" name="branchId" value={branch.id} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Branch name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            name="name"
            defaultValue={branch?.name || ""}
            placeholder="Dhanmondi Branch"
            maxLength={80}
            required
            aria-invalid={Boolean(errors.name)}
          />
        </Field>

        <Field
          label="Branch code"
          htmlFor="code"
          error={errors.code}
          hint="2-12 letters, numbers or hyphens. Stored in uppercase."
        >
          <Input
            id="code"
            name="code"
            defaultValue={branch?.code || ""}
            placeholder="DHK-DHN"
            maxLength={12}
            autoCapitalize="characters"
            required
            aria-invalid={Boolean(errors.code)}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Division" htmlFor="division" error={errors.division}>
          <Select
            id="division"
            name="division"
            value={division}
            onChange={(event) => setDivision(event.target.value)}
            required
          >
            {DIVISIONS.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="District" htmlFor="district" error={errors.district}>
          <Select
            key={division}
            id="district"
            name="district"
            defaultValue={branch?.district || ""}
            required
            aria-invalid={Boolean(errors.district)}
          >
            <option value="">Select a district</option>
            {districts.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label="Street address" htmlFor="address" error={errors.address}>
        <Input
          id="address"
          name="address"
          defaultValue={branch?.address || ""}
          placeholder="House 12, Road 7, Dhanmondi"
          maxLength={200}
          required
          aria-invalid={Boolean(errors.address)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Phone" htmlFor="phone" error={errors.phone}>
          <Input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={branch?.phone || ""}
            placeholder="01712345678"
            maxLength={20}
            required
            aria-invalid={Boolean(errors.phone)}
          />
        </Field>

        <Field
          label="Latitude"
          htmlFor="lat"
          error={errors.lat}
          hint="Optional, for the branch map."
        >
          <Input
            id="lat"
            name="lat"
            type="number"
            step="any"
            min="-90"
            max="90"
            defaultValue={branch?.lat ?? ""}
            placeholder="23.7461"
            aria-invalid={Boolean(errors.lat)}
          />
        </Field>

        <Field
          label="Longitude"
          htmlFor="lng"
          error={errors.lng}
          hint="Provide with the latitude."
        >
          <Input
            id="lng"
            name="lng"
            type="number"
            step="any"
            min="-180"
            max="180"
            defaultValue={branch?.lng ?? ""}
            placeholder="90.3742"
            aria-invalid={Boolean(errors.lng)}
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm text-body">
        <input
          type="checkbox"
          name="isActive"
          defaultChecked={editing ? branch.isActive : true}
          className="focus-ring h-4 w-4 rounded border-line text-teal"
        />
        Active branch
      </label>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-5">
        <Button type="submit" loading={pending}>
          {pending ? "Saving…" : editing ? "Save changes" : "Create branch"}
          <Save size={16} strokeWidth={2} />
        </Button>
        <Button href="/admin/branches" variant="ghost">
          Cancel
        </Button>
      </div>
    </form>
  );
}
