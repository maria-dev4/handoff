import clsx from "clsx";

export default function Card({ className, children, ...props }) {
  return (
    <div
      className={clsx(
        "rounded-xl border border-line bg-card shadow-card",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
