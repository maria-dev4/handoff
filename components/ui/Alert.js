import clsx from "clsx";

const tones = {
  error: "border-[#F3C9C9] bg-status-failed text-status-failed-ink",
  success: "border-[#BFE3CB] bg-status-delivered text-status-delivered-ink",
  info: "border-teal/25 bg-teal-tint text-teal-deep",
  warning: "border-[#F0D9A8] bg-status-progress text-status-progress-ink",
};

export default function Alert({ tone = "info", className, children }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={clsx(
        "rounded-lg border px-3.5 py-3 text-sm leading-relaxed",
        tones[tone],
        className,
      )}
    >
      {children}
    </div>
  );
}
