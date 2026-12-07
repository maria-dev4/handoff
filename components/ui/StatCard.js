import clsx from "clsx";
import Link from "next/link";

const tones = {
  teal: "bg-teal-tint text-teal-deep",
  success: "bg-status-delivered text-status-delivered-ink",
  warning: "bg-status-progress text-status-progress-ink",
  info: "bg-status-out text-status-out-ink",
  danger: "bg-status-failed text-status-failed-ink",
  neutral: "bg-status-cancelled text-status-cancelled-ink",
};

export default function StatCard({
  label,
  value,
  description,
  icon: Icon,
  href,
  tone = "teal",
}) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span
          className={clsx(
            "flex h-9 w-9 items-center justify-center rounded-lg",
            tones[tone],
          )}
        >
          {Icon ? <Icon size={17} strokeWidth={1.75} /> : null}
        </span>
        <span className="text-right text-2xl font-semibold tracking-tight text-body">
          {value}
        </span>
      </div>
      <p className="mt-3 text-sm font-medium text-body">{label}</p>
      {description ? (
        <p className="mt-0.5 text-xs leading-relaxed text-muted">
          {description}
        </p>
      ) : null}
    </>
  );

  const className =
    "rounded-xl border border-line bg-card p-5 shadow-card transition-colors";

  if (href) {
    return (
      <Link
        href={href}
        className={clsx(
          className,
          "focus-ring group block hover:border-teal/50",
        )}
      >
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
}
