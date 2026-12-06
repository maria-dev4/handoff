import clsx from "clsx";
import Link from "next/link";

const variants = {
  primary: "bg-teal text-ink hover:bg-teal-hover",
  dark: "bg-charcoal text-white hover:bg-charcoal-soft",
  outline: "border border-line bg-card text-body hover:bg-page",
  ghost: "text-body hover:bg-page",
  danger: "bg-danger text-white hover:bg-danger-hover",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

const base =
  "focus-ring inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60";

export default function Button({
  variant = "primary",
  size = "md",
  href,
  className,
  children,
  type = "button",
  ...props
}) {
  const classes = clsx(base, variants[variant], sizes[size], className);

  if (href) {
    return (
      <Link href={href} className={classes} {...props}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={classes} {...props}>
      {children}
    </button>
  );
}
