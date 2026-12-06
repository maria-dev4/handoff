import clsx from "clsx";

const tones = {
  neutral: "bg-status-cancelled text-status-cancelled-ink",
  teal: "bg-teal-tint text-teal-deep",
  success: "bg-status-delivered text-status-delivered-ink",
  warning: "bg-status-progress text-status-progress-ink",
  info: "bg-status-out text-status-out-ink",
  danger: "bg-status-failed text-status-failed-ink",
};

const statusTones = {
  active: "success",
  suspended: "warning",
  deactivated: "neutral",
};

const roleTones = {
  admin: "teal",
  operator: "info",
  customer: "neutral",
};

export function statusTone(status) {
  return statusTones[status] || "neutral";
}

export function roleTone(role) {
  return roleTones[role] || "neutral";
}

export default function Badge({
  tone = "neutral",
  className,
  capitalize = true,
  children,
}) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium",
        capitalize && "capitalize",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
