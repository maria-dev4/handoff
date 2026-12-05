export default function Divider({ children = "or" }) {
  return (
    <div className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
      <span className="h-px flex-1 bg-line" />
      {children}
      <span className="h-px flex-1 bg-line" />
    </div>
  );
}
