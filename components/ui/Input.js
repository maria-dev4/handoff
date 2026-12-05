import clsx from "clsx";

export const inputClass =
  "focus-ring h-11 w-full rounded-lg border border-line bg-card px-3 text-sm text-body placeholder:text-muted/70 transition-colors hover:border-[#CBD2DA] focus:border-teal disabled:bg-page disabled:text-muted";

export default function Input({ className, ...props }) {
  return <input className={clsx(inputClass, className)} {...props} />;
}
