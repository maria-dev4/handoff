import clsx from "clsx";

export const textareaClass =
  "focus-ring min-h-[96px] w-full rounded-lg border border-line bg-card px-3 py-2 text-sm text-body placeholder:text-muted/70 transition-colors hover:border-[#CBD2DA] focus:border-teal disabled:bg-page disabled:text-muted";

export default function Textarea({ className, ...props }) {
  return <textarea className={clsx(textareaClass, className)} {...props} />;
}
