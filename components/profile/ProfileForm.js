"use client";

import { useActionState, useState } from "react";
import { updateProfileAction } from "@/actions/profile";
import Alert from "@/components/ui/Alert";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import { useActionToast } from "@/lib/use-action-toast";

export default function ProfileForm({ user }) {
  const [state, formAction, pending] = useActionState(updateProfileAction, {});
  const [picture, setPicture] = useState(user.picture || "");
  const errors = state?.fieldErrors || {};
  const displayName = state?.ok ? state.name : user.name;

  useActionToast(state);

  return (
    <form action={formAction} className="space-y-5">
      {state?.message && !state?.ok ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <div className="flex items-center gap-4">
        <Avatar name={displayName} src={picture} size={56} />
        <div>
          <p className="text-sm font-medium text-body">Profile picture</p>
          <p className="text-xs leading-relaxed text-muted">
            Paste an image URL. Google profile photos appear automatically.
          </p>
        </div>
      </div>

      <Field label="Full name" htmlFor="name" error={errors.name}>
        <Input
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          defaultValue={user.name}
          required
          aria-invalid={Boolean(errors.name)}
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
          defaultValue={user.phone}
          placeholder="01712345678"
          aria-invalid={Boolean(errors.phone)}
        />
      </Field>

      <Field label="Picture URL" htmlFor="picture" error={errors.picture}>
        <Input
          id="picture"
          name="picture"
          type="url"
          inputMode="url"
          value={picture}
          onChange={(event) => setPicture(event.target.value)}
          placeholder="https://example.com/photo.jpg"
          aria-invalid={Boolean(errors.picture)}
        />
      </Field>

      <Field label="Email" htmlFor="email" hint="Email cannot be changed.">
        <Input id="email" type="email" value={user.email} disabled readOnly />
      </Field>

      <div className="flex justify-end border-t border-line pt-5">
        <Button type="submit" loading={pending}>
          {pending ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
