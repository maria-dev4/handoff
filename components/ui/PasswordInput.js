"use client";

import { useState } from "react";
import clsx from "clsx";
import { Eye, EyeOff } from "lucide-react";
import Input from "@/components/ui/Input";

export default function PasswordInput({ className, ...props }) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div className="relative">
      <Input
        {...props}
        type={visible ? "text" : "password"}
        className={clsx("pr-10", className)}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="focus-ring absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-lg text-muted transition-colors hover:text-body"
      >
        <Icon size={16} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
