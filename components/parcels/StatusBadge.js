import Badge from "@/components/ui/Badge";
import { parcelStatusMeta } from "@/config/statuses";

export default function StatusBadge({ status, className }) {
  const meta = parcelStatusMeta(status);

  return (
    <Badge tone={meta.tone} className={className} capitalize={false}>
      {meta.label}
    </Badge>
  );
}
