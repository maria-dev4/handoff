import clsx from "clsx";
import { inputClass } from "@/components/ui/Input";

export default function Select({ className, children, ...props }) {
  return (
    <select className={clsx(inputClass, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}
