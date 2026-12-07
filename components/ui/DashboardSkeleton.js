export default function DashboardSkeleton({ cards = 4, rows = 6 }) {
  return (
    <div className="animate-pulse">
      <div className="h-7 w-52 rounded-md bg-line" />
      <div className="mt-2 h-4 w-full max-w-xl rounded bg-line/70" />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }, (_, index) => (
          <div
            key={index}
            className="rounded-xl border border-line bg-card p-5 shadow-card"
          >
            <div className="flex items-start justify-between">
              <div className="h-9 w-9 rounded-lg bg-line/80" />
              <div className="h-7 w-14 rounded bg-line/80" />
            </div>
            <div className="mt-4 h-4 w-28 rounded bg-line/80" />
            <div className="mt-2 h-3 w-36 rounded bg-line/60" />
          </div>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-line bg-card shadow-card">
        <div className="border-b border-line p-4 sm:px-6">
          <div className="h-10 w-full max-w-md rounded-lg bg-line/60" />
        </div>
        <div className="divide-y divide-line">
          {Array.from({ length: rows }, (_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 px-4 py-4 sm:px-6"
            >
              <div className="h-4 w-24 rounded bg-line/80" />
              <div className="h-4 w-32 rounded bg-line/60" />
              <div className="h-4 w-20 rounded bg-line/60" />
              <div className="ml-auto h-6 w-16 rounded bg-line/60" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
