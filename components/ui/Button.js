import clsx from "clsx";
import Link from "next/link";
import { Loader2 } from "lucide-react";

const base =
  "focus-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[12px] font-medium transition-all duration-150 active:translate-y-px disabled:cursor-not-allowed";

const variants = {
  primary: "btn-primary",
  secondary:
    "border border-edge bg-card text-body hover:bg-page disabled:opacity-60",
  secondaryDark:
    "border border-edge-dark bg-transparent text-white hover:bg-white/5 disabled:opacity-60",
  dark: "bg-charcoal text-white hover:bg-charcoal-soft disabled:opacity-60",
  ghost: "text-body hover:bg-page disabled:opacity-60",
  danger: "bg-danger text-white hover:bg-danger-hover disabled:opacity-60",
  dangerOutline:
    "border border-[#F0CFCF] bg-card text-danger hover:bg-status-failed disabled:opacity-60",
};

const sizes = {
  sm: "px-3.5 py-2 text-sm",
  md: "px-[18px] py-[11px] text-sm",
  lg: "px-6 py-3 text-[15px]",
};

export default function Button({
  variant = "primary",
  size = "md",
  href,
  className,
  children,
  type = "button",
  loading = false,
  disabled = false,
  ...props
}) {
  const classes = clsx(base, variants[variant], sizes[size], className);
  const isDisabled = disabled || loading;

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Loader2
          size={16}
          strokeWidth={2}
          className="animate-spin"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </button>
  );
}
