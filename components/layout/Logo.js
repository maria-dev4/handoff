import clsx from "clsx";
import Link from "next/link";
import { PackageCheck } from "lucide-react";

export default function Logo({ inverted = false, className }) {
  return (
    <Link
      href="/"
      className={clsx("inline-flex items-center gap-2.5", className)}
      aria-label="Handoff home"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal text-ink">
        <PackageCheck size={18} strokeWidth={2} />
      </span>
      <span
        className={clsx(
          "text-lg font-semibold tracking-tight",
          inverted ? "text-white" : "text-body",
        )}
      >
        Handoff
      </span>
    </Link>
  );
}
